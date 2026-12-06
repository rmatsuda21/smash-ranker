import { useLingui } from "@lingui/react";

import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { GAMES } from "@/consts/games";
import { useEnabledGames } from "@/hooks/useEnabledGames";
import { GameId } from "@/types/Game";

type Props = {
  value: GameId;
  onChange: (game: GameId) => void;
  // The games to offer, when not all of them (in registry order).
  games?: GameId[];
  className?: string;
};

// Picks which game's characters a tool works with. Lists every game in the
// registry that is on for this visitor, so a new game shows up here without
// touching the callers. The game already picked is always listed, so a
// saved pick whose flag has since gone off still shows as chosen.
export const GameSwitch = ({
  value,
  onChange,
  games: offered,
  className,
}: Props) => {
  const { _ } = useLingui();
  const enabled = useEnabledGames();
  const games = (offered ?? enabled).filter(
    (game) => game === value || enabled.includes(game),
  );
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
