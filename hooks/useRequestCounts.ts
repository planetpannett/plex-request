import useServerUrl from '@app/hooks/useServerUrl';
import { Permission, useUser } from '@app/hooks/useUser';
import useSWR from 'swr';

export interface RequestCounts {
  total: number;
  pending: number;
  approved: number;
  processing: number;
  available: number;
  completed: number;
}

/**
 * Request totals for the Home counters and the Requests badge. Only fetched
 * for people who can see everyone's requests (admins / request managers).
 */
export default function useRequestCounts() {
  const serverUrl = useServerUrl();
  const { user, hasPermission } = useUser();
  const canSeeAll =
    !!user &&
    hasPermission([Permission.MANAGE_REQUESTS, Permission.REQUEST_VIEW], {
      type: 'or',
    });
  const { data } = useSWR<RequestCounts>(
    canSeeAll ? `${serverUrl}/api/v1/request/count` : null,
    { refreshInterval: 30000, shouldRetryOnError: false }
  );
  return { counts: canSeeAll ? data : undefined, canSeeAll };
}
