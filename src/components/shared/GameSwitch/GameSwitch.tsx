import { useLingui } from "@lingui/react";

import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { GAMES } from "@/consts/games";
import { useEnabledGames } from "@/hooks/useEnabledGames";
import { GameId } from "@/types/Game";

type Props = {
  value: GameId;
  onChange: (game: GameId) => void;
  className?: string;
};

// Picks which game's characters a tool works with. Lists every game in the
// registry that is on for this visitor, so a new game shows up here without
// touching the callers. The game already picked is always listed, so a
// saved pick whose flag has since gone off still shows as chosen.
export const GameSwitch = ({ value, onChange, className }: Props) => {
  const { _ } = useLingui();
  const games = [...useEnabledGames()];
  if (!games.includes(value)) games.push(value);

  return (
    <RadioGroup<GameId>
      className={className}
      value={value}
      onChange={onChange}
      options={games.map((game) => ({
        value: game,
        label: _(GAMES[game].label),
      }))}
    />
  );
};
