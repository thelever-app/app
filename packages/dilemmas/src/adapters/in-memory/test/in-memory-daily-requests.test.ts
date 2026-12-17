import { describeDailyRequestsContract } from '../../test/daily-requests.contract.ts';
import { InMemoryDailyRequests } from '../in-memory-daily-requests.ts';

describeDailyRequestsContract('InMemoryDailyRequests', async () => new InMemoryDailyRequests());
