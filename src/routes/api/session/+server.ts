import { json } from '@sveltejs/kit';

import { userToJson } from '$lib/server/auth';
import { listOngoingTournaments } from '$lib/server/tournaments';

import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
  const ongoingTournaments = locals.user ? await listOngoingTournaments(locals.user).catch((error) => {
    console.error('[tournament] failed to load ongoing tournaments', error);
    return [];
  }) : [];
  return json({
    currentUser: locals.user ? userToJson(locals.user) : null,
    hasOngoingTournament: ongoingTournaments.length > 0
  }, { headers: { 'cache-control': 'private, no-store' } });
};
