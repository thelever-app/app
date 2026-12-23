import { describe, expect, it } from 'vitest';
import { Dilemma } from '../../entities/dilemma.ts';
import { NotADilemmaOfAPlayerError } from '../../errors/not-a-dilemma-of-a-player.error.ts';
import { UnknownOptionError } from '../../errors/unknown-option.error.ts';
import { FixedIdGenerator } from '../support/fixed-id-generator.ts';

const CLASSIFICATION = {
  category: 'honesty',
  tags: ['testtag'],
  minimumAge: 16,
  type: 'standard',
  compromising: false,
  scale: 'everyday',
  fixedOrder: false,
};

const DATA = {
  text: 'TestDilemmaText',
  language: 'es',
  options: [{ text: 'TestOption1' }, { text: 'TestOption2' }],
  ...CLASSIFICATION,
};

/** The content of the first version, as an edit takes it. */
const CONTENT = {
  text: 'TestDilemmaText',
  options: [
    { id: 'TestOptionId1', text: 'TestOption1' },
    { id: 'TestOptionId2', text: 'TestOption2' },
  ],
  ...CLASSIFICATION,
};

const CHANGED = { ...CONTENT, text: 'TestChangedText' };

const REJECTION = {
  facts: { es: 'TestFacts', en: '[en] TestFacts' },
  rule: '4.2',
  decidedAt: new Date('2026-12-16T10:00:00Z'),
};

function ids() {
  return new FixedIdGenerator(
    'TestDilemmaId',
    'TestOptionId1',
    'TestOptionId2',
    'TestDilemmaPublicId',
    'TestOptionId3',
  );
}

function privateDilemma(filter: 'approved' | 'doubtful' = 'approved'): Dilemma {
  return Dilemma.createPrivate(DATA, 'TestIdentity', filter, ids());
}

/** An approved private dilemma with changes in review at version 2. */
function withChangesInReview(): Dilemma {
  const dilemma = privateDilemma();
  dilemma.edit(CHANGED, 'doubtful', ids());
  return dilemma;
}

describe('Dilemma.createPrivate', () => {
  it('should be private, of its creator, and approved when the filter approves it', () => {
    // Act
    const dilemma = privateDilemma();

    // Assert
    expect(dilemma.toSnapshot()).toMatchObject({
      id: 'TestDilemmaId',
      publicId: 'TestDilemmaPublicId',
      creator: { type: 'player', identity: 'TestIdentity' },
      visibility: 'private',
      version: {
        number: 1,
        status: 'approved',
        options: [
          { id: 'TestOptionId1', text: 'TestOption1' },
          { id: 'TestOptionId2', text: 'TestOption2' },
        ],
      },
    });
    expect(dilemma.canBeRead()).toBe(true);
    expect(dilemma.isPrivateOf('TestIdentity')).toBe(true);
    expect(dilemma.isPrivateOf('TestOther')).toBe(false);
    expect(dilemma.isCreatedBy('TestIdentity')).toBe(true);
    expect(dilemma.isCreatedBy('TestOther')).toBe(false);
  });

  it('should wait in review, out of the reach of players, when the filter finds it doubtful', () => {
    // Act
    const dilemma = privateDilemma('doubtful');

    // Assert
    expect(dilemma.status).toBe('in-review');
    expect(dilemma.canBeRead()).toBe(false);
  });
});

describe('Dilemma.edit', () => {
  it('should make a new version, approved at once, when the filter approves the changes', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    const changed = dilemma.edit(CHANGED, 'approved', ids());

    // Assert
    expect(changed).toBe(true);
    expect(dilemma.version).toBe(2);
    expect(dilemma.text).toBe('TestChangedText');
    expect(dilemma.status).toBe('approved');
    expect(dilemma.pending).toBeUndefined();
  });

  it('should keep doubtful changes apart, while the current version is still played', () => {
    // Act
    const dilemma = withChangesInReview();

    // Assert
    expect(dilemma.version).toBe(1);
    expect(dilemma.text).toBe('TestDilemmaText');
    expect(dilemma.canBeRead()).toBe(true);
    expect(dilemma.pending).toMatchObject({
      number: 2,
      text: 'TestChangedText',
      status: 'in-review',
    });
  });

  it('should make doubtful changes the current version of a dilemma never approved', () => {
    // Arrange
    const dilemma = privateDilemma('doubtful');

    // Act
    dilemma.edit(CHANGED, 'doubtful', ids());

    // Assert
    expect(dilemma.version).toBe(2);
    expect(dilemma.status).toBe('in-review');
    expect(dilemma.pending).toBeUndefined();
  });

  it('should replace the changes in review with new ones', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    dilemma.edit({ ...CONTENT, text: 'TestOtherText' }, 'doubtful', ids());

    // Assert
    expect(dilemma.pending).toMatchObject({ number: 3, text: 'TestOtherText' });
    expect(dilemma.version).toBe(1);
  });

  it('should drop the changes in review when approved changes come after them', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    dilemma.edit({ ...CONTENT, text: 'TestOtherText' }, 'approved', ids());

    // Assert
    expect(dilemma.pending).toBeUndefined();
    expect(dilemma.version).toBe(3);
    expect(dilemma.text).toBe('TestOtherText');
  });

  it('should change nothing when the content is the one it has', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    const changed = dilemma.edit(CONTENT, 'approved', ids());

    // Assert
    expect(changed).toBe(false);
    expect(dilemma.version).toBe(1);
  });

  it('should change nothing when the content is the one it has in review', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    const changed = dilemma.edit(CHANGED, 'doubtful', ids());

    // Assert
    expect(changed).toBe(false);
    expect(dilemma.pending?.number).toBe(2);
  });

  it('should give a new option an id of its own, and keep the ids of the others', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    dilemma.edit(
      { ...CONTENT, options: [...CONTENT.options, { text: 'TestOption3' }] },
      'approved',
      new FixedIdGenerator('TestOptionId3'),
    );

    // Assert
    expect(dilemma.options.map(({ id }) => id)).toEqual([
      'TestOptionId1',
      'TestOptionId2',
      'TestOptionId3',
    ]);
  });

  it('should not take an option it does not have', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    const act = () =>
      dilemma.edit(
        { ...CONTENT, options: [{ id: 'TestUnknown', text: 'TestOption1' }, CONTENT.options[1]!] },
        'approved',
        ids(),
      );

    // Assert
    expect(act).toThrow(UnknownOptionError);
  });

  it('should not edit a dilemma of the curation team', () => {
    // Arrange
    const dilemma = Dilemma.create(
      { ...DATA, options: ['TestOption1', 'TestOption2'] },
      new FixedIdGenerator('TestDilemmaId', 'TestOptionId1', 'TestOptionId2', 'TestPublicId'),
    );

    // Act
    const act = () => dilemma.edit(CHANGED, 'approved', ids());

    // Assert
    expect(act).toThrow(NotADilemmaOfAPlayerError);
  });

  it('should keep a dilemma the reports hid out of new games, with its new version', () => {
    // Arrange
    const dilemma = privateDilemma();
    dilemma.hideByReports();

    // Act
    dilemma.edit(CHANGED, 'approved', ids());

    // Assert
    expect(dilemma.status).toBe('hidden-by-reports');
    expect(dilemma.moderation?.statusBefore).toBe('approved');
  });
});

describe('Dilemma.approveVersion', () => {
  it('should make the changes in review the current version', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    const approved = dilemma.approveVersion(2);

    // Assert
    expect(approved).toBe(true);
    expect(dilemma.version).toBe(2);
    expect(dilemma.text).toBe('TestChangedText');
    expect(dilemma.status).toBe('approved');
    expect(dilemma.pending).toBeUndefined();
  });

  it('should approve a first version in review', () => {
    // Arrange
    const dilemma = privateDilemma('doubtful');

    // Act
    const approved = dilemma.approveVersion(1);

    // Assert
    expect(approved).toBe(true);
    expect(dilemma.status).toBe('approved');
  });

  it('should do nothing with a version that no longer waits', () => {
    // Arrange
    const dilemma = withChangesInReview();
    dilemma.discardChanges();

    // Act
    const approved = dilemma.approveVersion(2);

    // Assert
    expect(approved).toBe(false);
    expect(dilemma.version).toBe(1);
  });
});

describe('Dilemma.rejectVersion', () => {
  it('should discard the changes in review, and keep playing the current version', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    const rejected = dilemma.rejectVersion(2, REJECTION);

    // Assert
    expect(rejected).toBe(true);
    expect(dilemma.pending).toBeUndefined();
    expect(dilemma.status).toBe('approved');
    expect(dilemma.rejection).toBeUndefined();
  });

  it('should leave a first version in review rejected, with the reasons', () => {
    // Arrange
    const dilemma = privateDilemma('doubtful');

    // Act
    dilemma.rejectVersion(1, REJECTION);

    // Assert
    expect(dilemma.status).toBe('rejected');
    expect(dilemma.toSnapshot().version.rejection).toEqual(REJECTION);
  });

  it('should do nothing with an approved version', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    const rejected = dilemma.rejectVersion(1, REJECTION);

    // Assert
    expect(rejected).toBe(false);
    expect(dilemma.status).toBe('approved');
  });

  it('should forget the reasons of a rejected version once edited', () => {
    // Arrange
    const dilemma = privateDilemma('doubtful');
    dilemma.rejectVersion(1, REJECTION);

    // Act
    dilemma.edit(CHANGED, 'approved', ids());

    // Assert
    expect(dilemma.rejection).toBeUndefined();
    expect(dilemma.status).toBe('approved');
  });
});

describe('Dilemma.discardChanges', () => {
  it('should drop the changes in review', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    const discarded = dilemma.discardChanges();

    // Assert
    expect(discarded).toBe(true);
    expect(dilemma.pending).toBeUndefined();
    expect(dilemma.version).toBe(1);
  });

  it('should say nothing was discarded without changes in review', () => {
    // Act
    const discarded = privateDilemma().discardChanges();

    // Assert
    expect(discarded).toBe(false);
  });
});

describe('Dilemma.withdrawAndUnlink', () => {
  it('should withdraw it for good and leave it of nobody', () => {
    // Arrange
    const dilemma = withChangesInReview();

    // Act
    dilemma.withdrawAndUnlink();

    // Assert
    expect(dilemma.status).toBe('withdrawn');
    expect(dilemma.creator).toEqual({ type: 'unlinked-player' });
    expect(dilemma.pending).toBeUndefined();
  });
});

describe('Dilemma.withdrawByModeration', () => {
  it('should keep the statement of reasons of the team for the creator', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    dilemma.withdrawByModeration(REJECTION);

    // Assert
    expect(dilemma.status).toBe('withdrawn');
    expect(dilemma.rejection).toEqual(REJECTION);
  });

  it('should keep it when its creator edits it afterwards', () => {
    // Arrange
    const dilemma = privateDilemma();
    dilemma.withdrawByModeration(REJECTION);

    // Act
    dilemma.edit(CHANGED, 'approved', ids());

    // Assert
    expect(dilemma.status).toBe('withdrawn');
    expect(dilemma.rejection).toEqual(REJECTION);
  });

  it('should keep it with the dilemma it saves', () => {
    // Arrange
    const dilemma = privateDilemma();
    dilemma.withdrawByModeration(REJECTION);

    // Act
    const restored = Dilemma.restore(dilemma.toSnapshot());

    // Assert
    expect(restored.rejection).toEqual(REJECTION);
  });
});

describe('The translations of a private dilemma', () => {
  const TRANSLATED = {
    language: 'en',
    text: 'TestTranslatedText',
    options: ['TestTranslated1', 'TestTranslated2'],
    tags: ['testtranslatedtag'],
  };
  const translationIds = () =>
    new FixedIdGenerator('TestTranslationId', 'TestTrOption1', 'TestTrOption2', 'TestTrPublic');

  it('should start at the status of the original', () => {
    // Arrange
    const original = privateDilemma('doubtful');

    // Act
    const translation = Dilemma.translate(original, TRANSLATED, translationIds());

    // Assert
    expect(translation.status).toBe('in-review');
    expect(translation.visibility).toBe('private');
    expect(translation.creator).toEqual({ type: 'player', identity: 'TestIdentity' });
  });

  it('should be approved with the original', () => {
    // Arrange
    const original = privateDilemma('doubtful');
    const translation = Dilemma.translate(original, TRANSLATED, translationIds());
    original.approveVersion(1);

    // Act
    translation.followStatusOf(original);

    // Assert
    expect(translation.status).toBe('approved');
  });

  it('should translate a new version of the original at its status', () => {
    // Arrange
    const original = privateDilemma();
    const translation = Dilemma.translate(original, TRANSLATED, translationIds());
    original.edit(CHANGED, 'approved', ids());

    // Act
    translation.retranslate(original, TRANSLATED, translationIds());

    // Assert
    expect(translation.version).toBe(2);
    expect(translation.status).toBe('approved');
  });
});
