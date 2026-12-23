<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { enhance } from '$app/forms';
  import { t } from '$lib/i18n';
  import { playedPairs, samePairing, swissStandings, type SwissPairing, type SwissState } from '$lib/swiss';
  export let state: SwissState;
  export let revision: number;
  export let saving = false;
  const dispatch = createEventDispatcher<{ cancel: void }>();
  const round = state.rounds[state.rounds.length - 1];
  const earlier = state.rounds.slice(0, -1);
  const met = playedPairs(earlier);
  // Pairings are judged on the standings the round was generated from, not on scores entered since.
  const players = swissStandings({ ...state, rounds: earlier });
  const byId = new Map(players.map((player) => [player.memberId, player]));
  const name = (id: string | null) => byId.get(id ?? '')?.name ?? '';
  let draft: SwissPairing[] = round.matches.map((match) => [match.a, match.b]);
  $: changed = draft.some((pair, index) => !samePairing(round.matches[index], pair));
  $: cleared = round.matches.filter((match) => match.b && (match.outcome || (match.score && match.score.aWins + match.score.bWins > 0))
    && !draft.some((pair) => samePairing(match, pair)));
  /** Swapping keeps every player seated exactly once, so any draft can be saved. */
  function seat(table: number, side: number, id: string) {
    const previous = draft[table][side];
    draft = draft.map((pair) => pair.map((player) => player === id ? previous : player === previous ? id : player) as SwissPairing);
  }
</script>

<form method="POST" action="?/swiss" class="t-stack" use:enhance={() => {
  saving = true; return async ({ update }) => { try { await update({ reset: false }); } finally { saving = false; } };
}}>
  <input type="hidden" name="revision" value={revision} />
  <input type="hidden" name="pairings" value={JSON.stringify(draft)} />
  <p class="t-muted">{$t('tournament.editPairingsHelp')}{#if earlier.length}{' '}{$t('tournament.editPairingsPoints')}{/if}</p>
  {#each draft as pair, table}
    <div class="pairing border border-white/10 rounded p-2" data-pairing={table}>
      <div class="t-row t-between">
        <span class="t-muted">{$t('tournament.table')} {table + 1}{#if pair[1] === null}{' · '}{$t('tournament.bye')}{/if}</span>
        {#if pair[1] === null && byId.get(pair[0])?.byes}<span class="t-badge">{$t('tournament.repeatBye')}</span>
        {:else if met.has(`${pair[0]}|${pair[1]}`)}<span class="t-badge">{$t('tournament.rematch')}</span>{/if}
      </div>
      <div class="seats">
        {#each pair as player, side}
          {#if player !== null}
            <select class="t-input" aria-label={`${$t('tournament.table')} ${table + 1} · ${$t('tournament.seat')} ${side + 1}`} value={player} disabled={saving}
              on:change={(event) => seat(table, side, event.currentTarget.value)}>
              {#each players as option}<option value={option.memberId}>{option.name}{earlier.length ? ` (${option.points})` : ''}</option>{/each}
            </select>
          {/if}
        {/each}
      </div>
    </div>
  {/each}
  {#if cleared.length}
    <p class="cleared" role="status">{$t('tournament.clearedScores')} {cleared.map((match) => `${name(match.a)} ${match.score ? `${match.score.aWins}–${match.score.bWins}` : '—'} ${name(match.b)}`).join(', ')}</p>
  {/if}
  <div class="t-row">
    <button class="t-button" name="operation" value="pair" disabled={saving || !changed}>{$t('tournament.savePairings')}</button>
    <button class="t-button t-button-secondary" type="button" disabled={saving} on:click={() => dispatch('cancel')}>{$t('tournament.cancel')}</button>
  </div>
</form>

<style>
  .pairing { display: grid; gap: .375rem; }
  .seats { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: .375rem; }
  .cleared { border-left: 2px solid #eab308; padding: .5rem .75rem; color: #fde68a; font-size: .875rem; overflow-wrap: anywhere; }
</style>
