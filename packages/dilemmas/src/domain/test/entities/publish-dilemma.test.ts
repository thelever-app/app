import { describe, expect, it } from 'vitest';
import { Dilemma, type FilterOutcome } from '../../entities/dilemma.ts';
import { DilemmaNotPublishableError } from '../../errors/dilemma-not-publishable.error.ts';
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
  decidedAt: new Date('2026-12-23T10:00:00Z'),
};

const noIds = () => new FixedIdGenerator();

function privateDilemma(text = CONTENT.text): Dilemma {
  return Dilemma.createPrivate(
    {
      ...CLASSIFICATION,
      text,
      language: 'es',
      options: [{ text: 'TestOption1' }, { text: 'TestOption2' }],
    },
    'TestIdentity',
    'approved',
    new FixedIdGenerator('TestDilemmaId', 'TestOptionId1', 'TestOptionId2', 'TestPublicId'),
  );
}

function translationOf(original: Dilemma): Dilemma {
  return Dilemma.translate(
    original,
    {
      language: 'de',
      text: 'TestGermanText',
      options: ['TestGermanOption1', 'TestGermanOption2'],
      tags: ['testgermantag'],
    },
    new FixedIdGenerator(
      'TestGermanId',
      'TestGermanOptionId1',
      'TestGermanOptionId2',
      'TestGermanPublicId',
    ),
  );
}

function published(filter: FilterOutcome = 'approved'): Dilemma {
  const dilemma = privateDilemma();
  dilemma.publish(filter);
  return dilemma;
}

function inCatalog(): Dilemma {
  const dilemma = published();
  dilemma.enterCatalog();
  return dilemma;
}

describe('Dilemma.publish', () => {
  it('should enter the exploration when the filter approves it', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    dilemma.publish('approved');

    // Assert
    expect(dilemma.visibility).toBe('public');
    expect(dilemma.status).toBe('in-exploration');
    expect(dilemma.publication).toBeUndefined();
  });

  it('should start a version with the same content, so nothing played in private counts for it', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    dilemma.publish('approved');

    // Assert
    expect(dilemma.version).toBe(2);
    expect(dilemma.text).toBe('TestDilemmaText');
    expect(dilemma.options).toEqual(CONTENT.options);
  });

  it('should stay private and in play while a person reviews a doubtful one', () => {
    // Arrange
    const dilemma = privateDilemma();

    // Act
    dilemma.publish('doubtful');

    // Assert
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.status).toBe('approved');
    expect(dilemma.publication).toBe('in-review');
    expect(dilemma.version).toBe(1);
  });

  it('should wait for a person when it is about someone in the group, even if the filter approves it', () => {
    // Arrange
    const dilemma = privateDilemma('TestText about {gap}');

    // Act
    dilemma.publish('approved');

    // Assert
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.publication).toBe('in-review');
  });

  it.each([
    ['in review', () => published('doubtful')],
    ['already public', () => published()],
    [
      'with changes in review',
      () => {
        const dilemma = privateDilemma();
        dilemma.edit(CHANGED, 'doubtful', noIds());
        return dilemma;
      },
    ],
    [
      'hidden by reports',
      () => {
        const dilemma = privateDilemma();
        dilemma.hideByReports();
        return dilemma;
      },
    ],
    [
      'that left the exploration and was not edited',
      () => {
        const dilemma = published();
        dilemma.leaveExploration();
        return dilemma;
      },
    ],
    [
      'the team did not publish and was not edited',
      () => {
        const dilemma = published('doubtful');
        dilemma.rejectVersion(1, REJECTION);
        return dilemma;
      },
    ],
    ['that is a translation', () => translationOf(privateDilemma())],
  ])('should not publish one %s', (_case, arrange) => {
    // Arrange
    const dilemma = arrange();

    // Act
    const act = () => dilemma.publish('approved');

    // Assert
    expect(dilemma.canBePublished()).toBe(false);
    expect(act).toThrow(DilemmaNotPublishableError);
  });
});

describe('Dilemma, the decision of the team on a publication', () => {
  it('should enter the exploration once approved', () => {
    // Arrange
    const dilemma = published('doubtful');

    // Act
    const approved = dilemma.approveVersion(1);

    // Assert
    expect(approved).toBe(true);
    expect(dilemma.visibility).toBe('public');
    expect(dilemma.status).toBe('in-exploration');
    expect(dilemma.version).toBe(2);
    expect(dilemma.publication).toBeUndefined();
  });

  it('should stay private and in play once rejected, with the reasons', () => {
    // Arrange
    const dilemma = published('doubtful');

    // Act
    const rejected = dilemma.rejectVersion(1, REJECTION);

    // Assert
    expect(rejected).toBe(true);
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.status).toBe('approved');
    expect(dilemma.publication).toBe('rejected');
    expect(dilemma.rejection).toEqual(REJECTION);
  });

  it('should not wait for it once its creator cancels the publication', () => {
    // Arrange
    const dilemma = published('doubtful');

    // Act
    const cancelled = dilemma.cancelPublication();

    // Assert
    expect(cancelled).toBe(true);
    expect(dilemma.publication).toBeUndefined();
    expect(dilemma.approveVersion(1)).toBe(false);
    expect(dilemma.canBePublished()).toBe(true);
  });

  it('should have nothing to cancel without a publication in review', () => {
    // Act
    const cancelled = published().cancelPublication();

    // Assert
    expect(cancelled).toBe(false);
  });

  it('should cancel the publication in review when its creator edits it', () => {
    // Arrange
    const dilemma = published('doubtful');

    // Act
    dilemma.edit(CHANGED, 'approved', noIds());

    // Assert
    expect(dilemma.publication).toBeUndefined();
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.canBePublished()).toBe(true);
  });

  it('should cancel it too when the changes are doubtful', () => {
    // Arrange
    const dilemma = published('doubtful');

    // Act
    dilemma.edit(CHANGED, 'doubtful', noIds());

    // Assert
    expect(dilemma.publication).toBeUndefined();
    expect(dilemma.pending?.number).toBe(2);
  });
});

describe('Dilemma, the exploration', () => {
  it('should enter the general catalog', () => {
    // Arrange
    const dilemma = published();

    // Act
    dilemma.enterCatalog();

    // Assert
    expect(dilemma.status).toBe('in-catalog');
    expect(dilemma.visibility).toBe('public');
  });

  it('should be private again when it leaves the exploration, and in play for its creator', () => {
    // Arrange
    const dilemma = published();

    // Act
    dilemma.leaveExploration();

    // Assert
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.status).toBe('approved');
    expect(dilemma.publication).toBe('not-liked-enough');
  });

  it('should be publishable once edited after leaving the exploration', () => {
    // Arrange
    const dilemma = published();
    dilemma.leaveExploration();

    // Act
    dilemma.edit(CHANGED, 'approved', noIds());

    // Assert
    expect(dilemma.publication).toBeUndefined();
    expect(dilemma.canBePublished()).toBe(true);
  });

  it('should be withdrawn when it leaves the exploration without a creator', () => {
    // Arrange
    const dilemma = published();
    dilemma.unlink();

    // Act
    dilemma.leaveExploration();

    // Assert
    expect(dilemma.status).toBe('withdrawn');
    expect(dilemma.visibility).toBe('public');
  });

  it.each([
    ['in the catalog', inCatalog],
    ['private', () => privateDilemma()],
  ])('should change nothing in one %s', (_case, arrange) => {
    // Arrange
    const dilemma = arrange();
    const before = dilemma.toSnapshot();

    // Act
    dilemma.enterCatalog();
    dilemma.leaveExploration();

    // Assert
    expect(dilemma.toSnapshot()).toEqual(before);
  });
});

describe('Dilemma.edit of a public dilemma', () => {
  it('should go back to the exploration with the new version', () => {
    // Arrange
    const dilemma = inCatalog();

    // Act
    const changed = dilemma.edit(CHANGED, 'approved', noIds());

    // Assert
    expect(changed).toBe(true);
    expect(dilemma.status).toBe('in-exploration');
    expect(dilemma.version).toBe(3);
    expect(dilemma.text).toBe('TestChangedText');
  });

  it('should keep the previous version in the catalog while a person reviews doubtful changes', () => {
    // Arrange
    const dilemma = inCatalog();

    // Act
    dilemma.edit(CHANGED, 'doubtful', noIds());

    // Assert
    expect(dilemma.status).toBe('in-catalog');
    expect(dilemma.version).toBe(2);
    expect(dilemma.pending).toMatchObject({ number: 3, status: 'in-review' });
  });

  it('should wait for a person when the changes are about someone in the group', () => {
    // Arrange
    const dilemma = inCatalog();

    // Act
    dilemma.edit({ ...CONTENT, text: 'TestText about {gap}' }, 'approved', noIds());

    // Assert
    expect(dilemma.status).toBe('in-catalog');
    expect(dilemma.pending?.number).toBe(3);
  });

  it('should go back to the exploration once the team approves the changes', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.edit(CHANGED, 'doubtful', noIds());

    // Act
    dilemma.approveVersion(3);

    // Assert
    expect(dilemma.status).toBe('in-exploration');
    expect(dilemma.version).toBe(3);
  });

  it('should stay in the catalog as it was when the team rejects the changes', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.edit(CHANGED, 'doubtful', noIds());

    // Act
    dilemma.rejectVersion(3, REJECTION);

    // Assert
    expect(dilemma.status).toBe('in-catalog');
    expect(dilemma.version).toBe(2);
    expect(dilemma.pending).toBeUndefined();
  });

  it('should stay hidden when the reports hid it, and explore again once restored', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.hideByReports();

    // Act
    dilemma.edit(CHANGED, 'approved', noIds());

    // Assert
    expect(dilemma.status).toBe('hidden-by-reports');
    dilemma.restoreAfterReports();
    expect(dilemma.status).toBe('in-exploration');
  });
});

describe('Dilemma, the number of a version', () => {
  it.each([
    ['discarded', (dilemma: Dilemma) => dilemma.discardChanges()],
    ['rejected', (dilemma: Dilemma) => dilemma.rejectVersion(3, REJECTION)],
    ['replaced', () => true],
  ])('should never be the one of changes %s', (_case, undo) => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.edit(CHANGED, 'doubtful', noIds());
    undo(dilemma);

    // Act
    const restored = Dilemma.restore(dilemma.toSnapshot());
    restored.edit({ ...CONTENT, text: 'TestOtherText' }, 'doubtful', noIds());

    // Assert
    expect(restored.pending?.number).toBe(4);
    expect(restored.approveVersion(3)).toBe(false);
    expect(restored.approveVersion(4)).toBe(true);
    expect([restored.version, restored.text]).toEqual([4, 'TestOtherText']);
  });

  it('should not be the one of changes discarded when it is published either', () => {
    // Arrange
    const dilemma = privateDilemma();
    dilemma.edit(CHANGED, 'doubtful', noIds());
    dilemma.discardChanges();

    // Act
    dilemma.publish('approved');

    // Assert
    expect([dilemma.version, dilemma.text]).toEqual([3, 'TestDilemmaText']);
  });

  it('should be kept apart only while no version left has it', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.edit(CHANGED, 'doubtful', noIds());
    const waiting = dilemma.toSnapshot();

    // Act
    dilemma.discardChanges();

    // Assert
    expect(waiting.lastNumber).toBeUndefined();
    expect(dilemma.toSnapshot().lastNumber).toBe(3);
  });
});

describe('Dilemma.makePrivate', () => {
  it('should leave the catalog and stay in play for its creator', () => {
    // Arrange
    const dilemma = inCatalog();

    // Act
    dilemma.makePrivate();

    // Assert
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.status).toBe('approved');
    expect(dilemma.publication).toBeUndefined();
  });

  it('should keep the version it had, and so its likes, when published again without changes', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.makePrivate();

    // Act
    dilemma.publish('approved');

    // Assert
    expect(dilemma.version).toBe(2);
    expect(dilemma.status).toBe('in-exploration');
  });

  it('should stay hidden when the reports hid it', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.hideByReports();

    // Act
    dilemma.makePrivate();

    // Assert
    expect(dilemma.visibility).toBe('private');
    expect(dilemma.status).toBe('hidden-by-reports');
    expect(dilemma.moderation?.statusBefore).toBe('approved');
  });
});

describe('Dilemma.unlink', () => {
  it('should stay in the catalog without its author nor its changes in review', () => {
    // Arrange
    const dilemma = inCatalog();
    dilemma.edit(CHANGED, 'doubtful', noIds());

    // Act
    dilemma.unlink();

    // Assert
    expect(dilemma.creator).toEqual({ type: 'unlinked-player' });
    expect(dilemma.status).toBe('in-catalog');
    expect(dilemma.pending).toBeUndefined();
  });
});

describe('Dilemma.followPublicationOf', () => {
  it('should explore in its language when the filter approves the translation', () => {
    // Arrange
    const original = privateDilemma();
    const german = translationOf(original);
    original.publish('approved');

    // Act
    german.followPublicationOf(original, 'approved');

    // Assert
    expect(german.visibility).toBe('public');
    expect(german.status).toBe('in-exploration');
    expect(german.version).toBe(2);
    expect(german.translationOf).toEqual({ dilemmaId: 'TestDilemmaId', version: 2 });
  });

  it('should wait alone for a person when the filter doubts the translation', () => {
    // Arrange
    const original = privateDilemma();
    const german = translationOf(original);
    original.publish('approved');

    // Act
    german.followPublicationOf(original, 'doubtful');

    // Assert
    expect(german.visibility).toBe('public');
    expect(german.status).toBe('in-review');
    expect(original.status).toBe('in-exploration');
  });

  it('should join its original where it is once the team approves the translation', () => {
    // Arrange
    const original = privateDilemma();
    const german = translationOf(original);
    original.publish('approved');
    german.followPublicationOf(original, 'doubtful');
    original.enterCatalog();

    // Act
    const approved = german.approveVersion(2);
    german.followPublicationOf(original, 'approved');

    // Assert
    expect(approved).toBe(true);
    expect(german.status).toBe('in-catalog');
  });

  it('should be private again with its original', () => {
    // Arrange
    const original = privateDilemma();
    const german = translationOf(original);
    original.publish('approved');
    german.followPublicationOf(original, 'doubtful');
    original.leaveExploration();

    // Act
    german.followPublicationOf(original, 'approved');

    // Assert
    expect(german.visibility).toBe('private');
    expect(german.status).toBe('approved');
    expect(german.approveVersion(2)).toBe(false);
  });

  it('should keep a translation its creator reviewed as reviewed', () => {
    // Arrange
    const original = privateDilemma();
    const german = translationOf(original);
    german.correctTranslation({
      text: 'TestCorrectedText',
      options: ['TestGermanOption1', 'TestGermanOption2'],
    });
    original.publish('approved');

    // Act
    german.followPublicationOf(original, 'approved');

    // Assert
    expect(german.translation).toBe('reviewed');
    expect(german.text).toBe('TestCorrectedText');
  });

  it('should not bring back a translation the team rejected', () => {
    // Arrange
    const original = privateDilemma();
    const german = translationOf(original);
    original.publish('approved');
    german.followPublicationOf(original, 'doubtful');
    german.rejectVersion(2, REJECTION);
    original.makePrivate();
    german.makePrivate();
    original.publish('approved');

    // Act
    german.followPublicationOf(original, 'approved');

    // Assert
    expect(german.status).toBe('rejected');
    expect(german.canBeRead()).toBe(false);
  });
});

describe('Dilemma.correctTranslation', () => {
  it('should be reviewed, with a new version that translates the same version of its original', () => {
    // Arrange
    const german = translationOf(privateDilemma());

    // Act
    german.correctTranslation({
      text: 'TestCorrectedText',
      options: ['TestCorrectedOption1', 'TestGermanOption2'],
    });

    // Assert
    expect(german.translation).toBe('reviewed');
    expect(german.version).toBe(2);
    expect(german.translationOf).toEqual({ dilemmaId: 'TestDilemmaId', version: 1 });
    expect(german.options).toEqual([
      { id: 'TestGermanOptionId1', text: 'TestCorrectedOption1' },
      { id: 'TestGermanOptionId2', text: 'TestGermanOption2' },
    ]);
  });

  it('should be reviewed without a new version when its creator changes nothing', () => {
    // Arrange
    const german = translationOf(privateDilemma());

    // Act
    german.correctTranslation({
      text: 'TestGermanText',
      options: ['TestGermanOption1', 'TestGermanOption2'],
    });

    // Assert
    expect(german.translation).toBe('reviewed');
    expect(german.version).toBe(1);
  });
});
