import { handleGetParentDashboard } from './handler';

export type {
  ParentDashboardData,
  ChildDashboardOverview,
  RecentActivityItem,
  DashboardRouteOptions,
} from './handler';

export async function GET(): Promise<Response> {
  return handleGetParentDashboard();
}
