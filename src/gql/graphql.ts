/* eslint-disable */
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /**
   * The `JSON` scalar type represents JSON values as specified by
   * 		[ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf).
   */
  JSON: { input: any; output: any; }
  /**
   * Represents a Unix Timestamp. Supports up to 53 bit int values,
   * 		as that is JavaScript's internal memory allocation for integer values.
   */
  Timestamp: { input: any; output: any; }
};

/** A set of actions available for an entity to take */
export type ActionSet = {
  id?: Maybe<Scalars['ID']['output']>;
};

/** Represents the state of an activity */
export type ActivityState =
  /** Activity is active or in progress */
  | 'ACTIVE'
  /** Activity, like a set, has been called to start */
  | 'CALLED'
  /** Activity is done */
  | 'COMPLETED'
  /** Activity is created */
  | 'CREATED'
  /** Activity is invalid */
  | 'INVALID'
  /** Activity is queued to run */
  | 'QUEUED'
  /** Activity is ready to be started */
  | 'READY';

/** A user's address */
export type Address = {
  __typename?: 'Address';
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  countryId?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  state?: Maybe<Scalars['String']['output']>;
  stateId?: Maybe<Scalars['Int']['output']>;
};

/** Represents the name of the third-party service (e.g Twitter) for OAuth */
export type AuthorizationType =
  | 'BATTLENET'
  | 'DISCORD'
  | 'EPIC'
  | 'MIXER'
  | 'RIOT'
  | 'STEAM'
  | 'TWITCH'
  | 'TWITTER'
  | 'XBOX';

/** Bracket-specific configuration */
export type BracketConfig = {
  bracketType?: Maybe<BracketType>;
  id?: Maybe<Scalars['ID']['output']>;
};

/** Game specific H2H set data such as character, stage, and stock info */
export type BracketSetGameDataInput = {
  /** Score for entrant 1 (if applicable). For smash, this is stocks remaining. */
  entrant1Score?: InputMaybe<Scalars['Int']['input']>;
  /** Score for entrant 2 (if applicable). For smash, this is stocks remaining. */
  entrant2Score?: InputMaybe<Scalars['Int']['input']>;
  /** Game number */
  gameNum: Scalars['Int']['input'];
  /** List of selections for the game, typically character selections. */
  selections?: InputMaybe<Array<InputMaybe<BracketSetGameSelectionInput>>>;
  /** ID of the stage that was played for this game (if applicable) */
  stageId?: InputMaybe<Scalars['ID']['input']>;
  /** Entrant ID of game winner */
  winnerId?: InputMaybe<Scalars['ID']['input']>;
};

/** Game specific H2H selections made by the entrants, such as character info */
export type BracketSetGameSelectionInput = {
  /** Character selected by this entrant for this game. */
  characterId?: InputMaybe<Scalars['Int']['input']>;
  /** Entrant ID that made selection */
  entrantId: Scalars['ID']['input'];
};

/** The type of Bracket format that a Phase is configured with. */
export type BracketType =
  | 'CIRCUIT'
  | 'CUSTOM_SCHEDULE'
  | 'DOUBLE_ELIMINATION'
  | 'ELIMINATION_ROUNDS'
  | 'EXHIBITION'
  | 'MATCHMAKING'
  | 'RACE'
  | 'ROUND_ROBIN'
  | 'SINGLE_ELIMINATION'
  | 'SWISS';

/** A character in a videogame */
export type Character = {
  __typename?: 'Character';
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** Name of Character */
  name?: Maybe<Scalars['String']['output']>;
};


/** A character in a videogame */
export type CharacterImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};

/** Comparison operator */
export type Comparator =
  | 'EQUAL'
  | 'GREATER_THAN'
  | 'GREATER_THAN_OR_EQUAL'
  | 'LESS_THAN'
  | 'LESS_THAN_OR_EQUAL';

/** Name, address, etc */
export type ContactInfo = {
  __typename?: 'ContactInfo';
  /** Participant City Name */
  city?: Maybe<Scalars['String']['output']>;
  /** Participant Country Name */
  country?: Maybe<Scalars['String']['output']>;
  /** Participant Country (region) id */
  countryId?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  /** First Name */
  nameFirst?: Maybe<Scalars['String']['output']>;
  /** Last Name */
  nameLast?: Maybe<Scalars['String']['output']>;
  /** Phone number */
  phoneNumber?: Maybe<Scalars['String']['output']>;
  /** Participant State Name */
  state?: Maybe<Scalars['String']['output']>;
  /** Participant State (region) id */
  stateId?: Maybe<Scalars['Int']['output']>;
  /** Zip or Postal Code */
  zipcode?: Maybe<Scalars['String']['output']>;
};

/** An entrant in an event */
export type Entrant = {
  __typename?: 'Entrant';
  event?: Maybe<Event>;
  id?: Maybe<Scalars['ID']['output']>;
  /** Entrant's seed number in the first phase of the event. */
  initialSeedNum?: Maybe<Scalars['Int']['output']>;
  isDisqualified?: Maybe<Scalars['Boolean']['output']>;
  /** The entrant name as it appears in bracket: gamerTag of the participant or team name */
  name?: Maybe<Scalars['String']['output']>;
  /** Paginated sets for this entrant */
  paginatedSets?: Maybe<SetConnection>;
  participants?: Maybe<Array<Maybe<Participant>>>;
  seeds?: Maybe<Array<Maybe<Seed>>>;
  skill?: Maybe<Scalars['Int']['output']>;
  /** Standing for this entrant given an event. All entrants queried must be in the same event (for now). */
  standing?: Maybe<Standing>;
  /** @deprecated DEPRECATED. Use streams instead, which supports multiple stream types and teams. */
  stream?: Maybe<Streams>;
  streams?: Maybe<Array<Maybe<Streams>>>;
  /** Team linked to this entrant, if one exists */
  team?: Maybe<Team>;
};


/** An entrant in an event */
export type EntrantPaginatedSetsArgs = {
  filters?: InputMaybe<SetFilters>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortType?: InputMaybe<SetSortType>;
};

export type EntrantConnection = {
  __typename?: 'EntrantConnection';
  nodes?: Maybe<Array<Maybe<Entrant>>>;
  pageInfo?: Maybe<PageInfo>;
};

/** An event in a tournament */
export type Event = {
  __typename?: 'Event';
  /** How long before the event start will the check-in end (in seconds) */
  checkInBuffer?: Maybe<Scalars['Int']['output']>;
  /** How long the event check-in will last (in seconds) */
  checkInDuration?: Maybe<Scalars['Int']['output']>;
  /** Whether check-in is enabled for this event */
  checkInEnabled?: Maybe<Scalars['Boolean']['output']>;
  /** Rough categorization of event tier, denoting relative importance in the competitive scene */
  competitionTier?: Maybe<Scalars['Int']['output']>;
  /** When the event was created (unix timestamp) */
  createdAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Last date attendees are able to create teams for team events */
  deckSubmissionDeadline?: Maybe<Scalars['Timestamp']['output']>;
  /**
   * Maximum number of participants each Entrant can have
   * @deprecated Migrate to teamRosterSize
   */
  entrantSizeMax?: Maybe<Scalars['Int']['output']>;
  /**
   * Minimum number of participants each Entrant can have
   * @deprecated Migrate to teamRosterSize
   */
  entrantSizeMin?: Maybe<Scalars['Int']['output']>;
  /** The entrants that belong to an event, paginated by filter criteria */
  entrants?: Maybe<EntrantConnection>;
  /** How much it costs to enter this event */
  entryFee?: Maybe<Scalars['Float']['output']>;
  /** Whether the event has decks */
  hasDecks?: Maybe<Scalars['Boolean']['output']>;
  /** Are player tasks enabled for this event */
  hasTasks?: Maybe<Scalars['Boolean']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** Whether the event is an online event or not */
  isOnline?: Maybe<Scalars['Boolean']['output']>;
  league?: Maybe<League>;
  /** Markdown field for match rules/instructions */
  matchRulesMarkdown?: Maybe<Scalars['String']['output']>;
  /** Title of event set by organizer */
  name?: Maybe<Scalars['String']['output']>;
  /** Gets the number of entrants in this event */
  numEntrants?: Maybe<Scalars['Int']['output']>;
  /** The phase groups that belong to an event. */
  phaseGroups?: Maybe<Array<Maybe<PhaseGroup>>>;
  /** The phases that belong to an event. */
  phases?: Maybe<Array<Maybe<Phase>>>;
  /** TO settings for prizing */
  prizingInfo?: Maybe<Scalars['JSON']['output']>;
  publishing?: Maybe<Scalars['JSON']['output']>;
  /** Markdown field for event rules/instructions */
  rulesMarkdown?: Maybe<Scalars['String']['output']>;
  /** Id of the event ruleset */
  rulesetId?: Maybe<Scalars['Int']['output']>;
  /**
   * Settings pulled from the event ruleset, if one exists
   * @deprecated Use ruleset
   */
  rulesetSettings?: Maybe<Scalars['JSON']['output']>;
  /** Paginated sets for this Event */
  sets?: Maybe<SetConnection>;
  slug?: Maybe<Scalars['String']['output']>;
  /** Paginated list of standings */
  standings?: Maybe<StandingConnection>;
  /** When does this event start? */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
  /** The state of the Event. */
  state?: Maybe<ActivityState>;
  /** Paginated stations on this event */
  stations?: Maybe<StationsConnection>;
  /** Last date attendees are able to create teams for team events */
  teamManagementDeadline?: Maybe<Scalars['Timestamp']['output']>;
  /** If this is a teams event, returns whether or not teams can set custom names */
  teamNameAllowed?: Maybe<Scalars['Boolean']['output']>;
  /** Team roster size requirements */
  teamRosterSize?: Maybe<TeamRosterSize>;
  tournament?: Maybe<Tournament>;
  /** The type of the event, whether an entrant will have one participant or multiple */
  type?: Maybe<Scalars['Int']['output']>;
  /** When the event was last modified (unix timestamp) */
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Whether the event uses the new EventSeeds for seeding */
  useEventSeeds?: Maybe<Scalars['Boolean']['output']>;
  /** The entrant (if applicable) for a given user in this event */
  userEntrant?: Maybe<Entrant>;
  videogame?: Maybe<Videogame>;
  /** The waves being used by the event */
  waves?: Maybe<Array<Maybe<Wave>>>;
};


/** An event in a tournament */
export type EventEntrantsArgs = {
  query?: InputMaybe<EventEntrantPageQuery>;
};


/** An event in a tournament */
export type EventImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** An event in a tournament */
export type EventPhasesArgs = {
  phaseId?: InputMaybe<Scalars['ID']['input']>;
  state?: InputMaybe<ActivityState>;
};


/** An event in a tournament */
export type EventSetsArgs = {
  filters?: InputMaybe<SetFilters>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortType?: InputMaybe<SetSortType>;
};


/** An event in a tournament */
export type EventStandingsArgs = {
  query: StandingPaginationQuery;
};


/** An event in a tournament */
export type EventStationsArgs = {
  query?: InputMaybe<StationFilter>;
};


/** An event in a tournament */
export type EventUserEntrantArgs = {
  userId?: InputMaybe<Scalars['ID']['input']>;
};


/** An event in a tournament */
export type EventWavesArgs = {
  phaseId?: InputMaybe<Scalars['ID']['input']>;
};

export type EventConnection = {
  __typename?: 'EventConnection';
  nodes?: Maybe<Array<Maybe<Event>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type EventEntrantPageQuery = {
  filter?: InputMaybe<EventEntrantPageQueryFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type EventEntrantPageQueryFilter = {
  name?: InputMaybe<Scalars['String']['input']>;
};

export type EventFilter = {
  fantasyEventId?: InputMaybe<Scalars['ID']['input']>;
  fantasyRosterHash?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ids?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  published?: InputMaybe<Scalars['Boolean']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  type?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  videogameId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

/** Name and Gamertag of the owner of an event in a league */
export type EventOwner = {
  __typename?: 'EventOwner';
  email?: Maybe<Scalars['String']['output']>;
  eventId?: Maybe<Scalars['ID']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  gamerTag?: Maybe<Scalars['String']['output']>;
};

export type EventOwnerConnection = {
  __typename?: 'EventOwnerConnection';
  nodes?: Maybe<Array<Maybe<EventOwner>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type EventOwnersQuery = {
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** An event-level Team, in the context of some competition */
export type EventTeam = Team & {
  __typename?: 'EventTeam';
  /** Uniquely identifying token for team. Same as the hashed part of the slug */
  discriminator?: Maybe<Scalars['String']['output']>;
  /** @deprecated Use the entrant field off the EventTeam type */
  entrant?: Maybe<Entrant>;
  /** @deprecated Use the event field off the EventTeam type */
  event?: Maybe<Event>;
  globalTeam?: Maybe<GlobalTeam>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  members?: Maybe<Array<Maybe<TeamMember>>>;
  name?: Maybe<Scalars['String']['output']>;
};


/** An event-level Team, in the context of some competition */
export type EventTeamImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** An event-level Team, in the context of some competition */
export type EventTeamMembersArgs = {
  status?: InputMaybe<Array<InputMaybe<TeamMemberStatus>>>;
};

export type EventTeamConnection = {
  __typename?: 'EventTeamConnection';
  nodes?: Maybe<Array<Maybe<EventTeam>>>;
  pageInfo?: Maybe<PageInfo>;
};

/** Used for league application tiers */
export type EventTier = {
  __typename?: 'EventTier';
  id?: Maybe<Scalars['ID']['output']>;
  /** Name of this tier */
  name?: Maybe<Scalars['String']['output']>;
};

/** A game represents a single game within a set. */
export type Game = {
  __typename?: 'Game';
  /** Score of entrant 1. For smash, this is equivalent to stocks remaining. */
  entrant1Score?: Maybe<Scalars['Int']['output']>;
  /** Score of entrant 2. For smash, this is equivalent to stocks remaining. */
  entrant2Score?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  orderNum?: Maybe<Scalars['Int']['output']>;
  /** Selections for this game such as character, etc. */
  selections?: Maybe<Array<Maybe<GameSelection>>>;
  /** The stage that this game was played on (if applicable) */
  stage?: Maybe<Stage>;
  state?: Maybe<Scalars['Int']['output']>;
  winnerId?: Maybe<Scalars['Int']['output']>;
};


/** A game represents a single game within a set. */
export type GameImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};

/** A selection for this game. i.e. character/stage selection, etc */
export type GameSelection = {
  __typename?: 'GameSelection';
  /** If this is a character selection, returns the selected character. */
  character?: Maybe<Character>;
  /** The entrant who this selection is for */
  entrant?: Maybe<Entrant>;
  id?: Maybe<Scalars['ID']['output']>;
  orderNum?: Maybe<Scalars['Int']['output']>;
  /**
   * The participant who this selection is for. This is only populated if there are
   * selections for multiple participants of a single entrant
   */
  participant?: Maybe<Participant>;
  selectionType?: Maybe<GameSelectionType>;
  selectionValue?: Maybe<Scalars['Int']['output']>;
};

/** The type of selection i.e. is it for a character or something else */
export type GameSelectionType =
  /** Character selection */
  | 'CHARACTER';

/** Global Team */
export type GlobalTeam = Team & {
  __typename?: 'GlobalTeam';
  /** Uniquely identifying token for team. Same as the hashed part of the slug */
  discriminator?: Maybe<Scalars['String']['output']>;
  /** @deprecated Use the entrant field off the EventTeam type */
  entrant?: Maybe<Entrant>;
  /** @deprecated Use the event field off the EventTeam type */
  event?: Maybe<Event>;
  eventTeams?: Maybe<EventTeamConnection>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** Leagues-level teams for leagues this team is competing in */
  leagueTeams?: Maybe<EventTeamConnection>;
  members?: Maybe<Array<Maybe<TeamMember>>>;
  name?: Maybe<Scalars['String']['output']>;
};


/** Global Team */
export type GlobalTeamEventTeamsArgs = {
  query?: InputMaybe<TeamPaginationQuery>;
};


/** Global Team */
export type GlobalTeamImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** Global Team */
export type GlobalTeamLeagueTeamsArgs = {
  query?: InputMaybe<TeamPaginationQuery>;
};


/** Global Team */
export type GlobalTeamMembersArgs = {
  status?: InputMaybe<Array<InputMaybe<TeamMemberStatus>>>;
};

/** An image */
export type Image = {
  __typename?: 'Image';
  height?: Maybe<Scalars['Float']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  ratio?: Maybe<Scalars['Float']['output']>;
  type?: Maybe<Scalars['String']['output']>;
  url?: Maybe<Scalars['String']['output']>;
  width?: Maybe<Scalars['Float']['output']>;
};


/** An image */
export type ImageUrlArgs = {
  width?: InputMaybe<Scalars['Int']['input']>;
};

/** A league */
export type League = {
  __typename?: 'League';
  addrState?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  countryCode?: Maybe<Scalars['String']['output']>;
  /** When the tournament was created (unix timestamp) */
  createdAt?: Maybe<Scalars['Timestamp']['output']>;
  currency?: Maybe<Scalars['String']['output']>;
  /** When the tournament ends */
  endAt?: Maybe<Scalars['Timestamp']['output']>;
  entrantCount?: Maybe<Scalars['Int']['output']>;
  eventOwners?: Maybe<EventOwnerConnection>;
  /** When does event registration close */
  eventRegistrationClosesAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Paginated list of events in a league */
  events?: Maybe<EventConnection>;
  /**
   * Hacked "progression" into this final event
   * @deprecated No longer used
   */
  finalEventId?: Maybe<Scalars['Int']['output']>;
  /** True if tournament has at least one offline event */
  hasOfflineEvents?: Maybe<Scalars['Boolean']['output']>;
  hasOnlineEvents?: Maybe<Scalars['Boolean']['output']>;
  hashtag?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** True if tournament has at least one online event */
  isOnline?: Maybe<Scalars['Boolean']['output']>;
  lat?: Maybe<Scalars['Float']['output']>;
  links?: Maybe<TournamentLinks>;
  lng?: Maybe<Scalars['Float']['output']>;
  mapsPlaceId?: Maybe<Scalars['String']['output']>;
  /** The tournament name */
  name?: Maybe<Scalars['String']['output']>;
  /**
   * Top X number of people in the standings who progress to final event
   * @deprecated No longer used
   */
  numProgressingToFinalEvent?: Maybe<Scalars['Int']['output']>;
  numUniquePlayers?: Maybe<Scalars['Int']['output']>;
  postalCode?: Maybe<Scalars['String']['output']>;
  primaryContact?: Maybe<Scalars['String']['output']>;
  primaryContactType?: Maybe<Scalars['String']['output']>;
  /** Publishing settings for this tournament */
  publishing?: Maybe<Scalars['JSON']['output']>;
  /** When does registration for the tournament end */
  registrationClosesAt?: Maybe<Scalars['Timestamp']['output']>;
  rules?: Maybe<Scalars['String']['output']>;
  /** The short slug used to form the url */
  shortSlug?: Maybe<Scalars['String']['output']>;
  /** Whether standings for this league should be visible */
  showStandings?: Maybe<Scalars['Boolean']['output']>;
  slug?: Maybe<Scalars['String']['output']>;
  /** Paginated list of standings */
  standings?: Maybe<StandingConnection>;
  /** When the tournament Starts */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
  /** State of the tournament, can be ActivityState::CREATED, ActivityState::ACTIVE, or ActivityState::COMPLETED */
  state?: Maybe<Scalars['Int']['output']>;
  /** When is the team creation deadline */
  teamCreationClosesAt?: Maybe<Scalars['Timestamp']['output']>;
  tiers?: Maybe<Array<Maybe<EventTier>>>;
  /** The timezone of the tournament */
  timezone?: Maybe<Scalars['String']['output']>;
  /** The type of tournament from TournamentType */
  tournamentType?: Maybe<Scalars['Int']['output']>;
  /** When the tournament was last modified (unix timestamp) */
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Build Tournament URL */
  url?: Maybe<Scalars['String']['output']>;
  venueAddress?: Maybe<Scalars['String']['output']>;
  venueName?: Maybe<Scalars['String']['output']>;
  videogames?: Maybe<Array<Maybe<Videogame>>>;
};


/** A league */
export type LeagueEventOwnersArgs = {
  query?: InputMaybe<EventOwnersQuery>;
};


/** A league */
export type LeagueEventsArgs = {
  query?: InputMaybe<LeagueEventsQuery>;
};


/** A league */
export type LeagueImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** A league */
export type LeagueStandingsArgs = {
  query?: InputMaybe<StandingGroupStandingPageFilter>;
};


/** A league */
export type LeagueUrlArgs = {
  relative?: InputMaybe<Scalars['Boolean']['input']>;
  tab?: InputMaybe<Scalars['String']['input']>;
};

export type LeagueConnection = {
  __typename?: 'LeagueConnection';
  nodes?: Maybe<Array<Maybe<League>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type LeagueEventsFilter = {
  leagueEntrantId?: InputMaybe<Scalars['ID']['input']>;
  pointMappingGroupIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  search?: InputMaybe<PaginationSearchType>;
  tierIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  upcoming?: InputMaybe<Scalars['Boolean']['input']>;
  userId?: InputMaybe<Scalars['ID']['input']>;
};

export type LeagueEventsQuery = {
  filter?: InputMaybe<LeagueEventsFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type LeaguePageFilter = {
  activeShops?: InputMaybe<Scalars['Boolean']['input']>;
  afterDate?: InputMaybe<Scalars['Timestamp']['input']>;
  beforeDate?: InputMaybe<Scalars['Timestamp']['input']>;
  computedUpdatedAt?: InputMaybe<Scalars['Timestamp']['input']>;
  hasBannerImages?: InputMaybe<Scalars['Boolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ids?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  isFeatured?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  /** ID of the user that owns this league. */
  ownerId?: InputMaybe<Scalars['ID']['input']>;
  past?: InputMaybe<Scalars['Boolean']['input']>;
  publiclySearchable?: InputMaybe<Scalars['Boolean']['input']>;
  published?: InputMaybe<Scalars['Boolean']['input']>;
  upcoming?: InputMaybe<Scalars['Boolean']['input']>;
  videogameIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type LeagueQuery = {
  filter?: InputMaybe<LeaguePageFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sort?: InputMaybe<TournamentPaginationSort>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type LocationFilterType = {
  city?: InputMaybe<Scalars['String']['input']>;
  countryCode?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<Scalars['String']['input']>;
};

/** Match-level configuration */
export type MatchConfig = {
  bracketType?: Maybe<BracketType>;
  id?: Maybe<Scalars['ID']['output']>;
};

/** Different options available for verifying player-reported match results */
export type MatchConfigVerificationMethod =
  | 'ANY'
  | 'STREAM_ME'
  | 'TWITCH'
  | 'YOUTUBE';

export type Mutation = {
  __typename?: 'Mutation';
  /** Assign a station to a set. If there is a stream attached to the station, the set will be assigned to the stream as well. */
  assignStation?: Maybe<Set>;
  /** Assign a stream to a set */
  assignStream?: Maybe<Set>;
  /** Delete a phase by id */
  deletePhase?: Maybe<Scalars['Boolean']['output']>;
  /** Delete a station by id */
  deleteStation?: Maybe<Scalars['Boolean']['output']>;
  /** Delete a wave by id */
  deleteWave?: Maybe<Scalars['Boolean']['output']>;
  /** Generate tournament registration Token on behalf of user */
  generateRegistrationToken?: Maybe<Scalars['String']['output']>;
  /** Update a set to called state */
  markSetCalled?: Maybe<Set>;
  /** Update a set to called state */
  markSetInProgress?: Maybe<Set>;
  /** Register for tournament */
  registerForTournament?: Maybe<Participant>;
  /**
   * Report set winner or game stats for a H2H bracket set. If winnerId is
   * supplied, mark set as complete. gameData parameter will overwrite any existing
   * reported game data. To report only the set score (games won by each entrant)
   * without per-game data, pass winnerId with entrant1Score and entrant2Score.
   */
  reportBracketSet?: Maybe<Array<Maybe<Set>>>;
  /** Resets set to initial state, can affect other sets and phase groups */
  resetSet?: Maybe<Set>;
  /** Automatically attempt to resolve all schedule conflicts. Returns a list of changed seeds */
  resolveScheduleConflicts?: Maybe<Array<Maybe<Seed>>>;
  /** Swap two seed ids in a phase */
  swapSeeds?: Maybe<Array<Maybe<Seed>>>;
  /**
   * Update game stats for a H2H bracket set. Set winner cannot be changed with
   * this function, use the resetSet mutation instead.
   */
  updateBracketSet?: Maybe<Set>;
  /** Update set of phase groups in a phase */
  updatePhaseGroups?: Maybe<Array<Maybe<PhaseGroup>>>;
  /** Update the seeding for a phase */
  updatePhaseSeeding?: Maybe<Phase>;
  /** Update a set's vodUrl */
  updateVodUrl?: Maybe<Set>;
  /** Create or update a Phase */
  upsertPhase?: Maybe<Phase>;
  /** Add or update a station by id */
  upsertStation?: Maybe<Stations>;
  /** Add or update a wave by id */
  upsertWave?: Maybe<Wave>;
};


export type MutationAssignStationArgs = {
  setId: Scalars['ID']['input'];
  stationId: Scalars['ID']['input'];
};


export type MutationAssignStreamArgs = {
  setId: Scalars['ID']['input'];
  streamId: Scalars['ID']['input'];
};


export type MutationDeletePhaseArgs = {
  phaseId: Scalars['ID']['input'];
};


export type MutationDeleteStationArgs = {
  stationId: Scalars['ID']['input'];
};


export type MutationDeleteWaveArgs = {
  waveId: Scalars['ID']['input'];
};


export type MutationGenerateRegistrationTokenArgs = {
  registration: TournamentRegistrationInput;
  userId: Scalars['ID']['input'];
};


export type MutationMarkSetCalledArgs = {
  setId: Scalars['ID']['input'];
};


export type MutationMarkSetInProgressArgs = {
  setId: Scalars['ID']['input'];
};


export type MutationRegisterForTournamentArgs = {
  registration?: InputMaybe<TournamentRegistrationInput>;
  registrationToken?: InputMaybe<Scalars['String']['input']>;
};


export type MutationReportBracketSetArgs = {
  entrant1Score?: InputMaybe<Scalars['Int']['input']>;
  entrant2Score?: InputMaybe<Scalars['Int']['input']>;
  gameData?: InputMaybe<Array<InputMaybe<BracketSetGameDataInput>>>;
  isDQ?: InputMaybe<Scalars['Boolean']['input']>;
  setId: Scalars['ID']['input'];
  winnerId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationResetSetArgs = {
  resetDependentSets?: InputMaybe<Scalars['Boolean']['input']>;
  setId: Scalars['ID']['input'];
};


export type MutationResolveScheduleConflictsArgs = {
  options?: InputMaybe<ResolveConflictsOptions>;
  tournamentId: Scalars['ID']['input'];
};


export type MutationSwapSeedsArgs = {
  phaseId: Scalars['ID']['input'];
  seed1Id: Scalars['ID']['input'];
  seed2Id: Scalars['ID']['input'];
};


export type MutationUpdateBracketSetArgs = {
  gameData?: InputMaybe<Array<InputMaybe<BracketSetGameDataInput>>>;
  isDQ?: InputMaybe<Scalars['Boolean']['input']>;
  setId: Scalars['ID']['input'];
  winnerId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationUpdatePhaseGroupsArgs = {
  groupConfigs: Array<InputMaybe<PhaseGroupUpdateInput>>;
};


export type MutationUpdatePhaseSeedingArgs = {
  options?: InputMaybe<UpdatePhaseSeedingOptions>;
  phaseId: Scalars['ID']['input'];
  seedMapping: Array<InputMaybe<UpdatePhaseSeedInfo>>;
};


export type MutationUpdateVodUrlArgs = {
  setId: Scalars['ID']['input'];
  vodUrl?: InputMaybe<Scalars['String']['input']>;
};


export type MutationUpsertPhaseArgs = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  payload: PhaseUpsertInput;
  phaseId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationUpsertStationArgs = {
  fields: StationUpsertInput;
  stationId?: InputMaybe<Scalars['ID']['input']>;
  tournamentId?: InputMaybe<Scalars['ID']['input']>;
};


export type MutationUpsertWaveArgs = {
  fields: WaveUpsertInput;
  tournamentId?: InputMaybe<Scalars['ID']['input']>;
  waveId?: InputMaybe<Scalars['ID']['input']>;
};

export type PageInfo = {
  __typename?: 'PageInfo';
  filter?: Maybe<Scalars['JSON']['output']>;
  page?: Maybe<Scalars['Int']['output']>;
  perPage?: Maybe<Scalars['Int']['output']>;
  sortBy?: Maybe<Scalars['String']['output']>;
  total?: Maybe<Scalars['Int']['output']>;
  totalPages?: Maybe<Scalars['Int']['output']>;
};

export type PaginationSearchType = {
  fieldsToSearch?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  searchString?: InputMaybe<Scalars['String']['input']>;
};

/** A participant of a tournament; either a spectator or competitor */
export type Participant = {
  __typename?: 'Participant';
  /** If this participant was checked-in by admin */
  checkedIn?: Maybe<Scalars['Boolean']['output']>;
  /** The time this participant was checked-in by admin */
  checkedInAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Info for connected accounts to external services. */
  connectedAccounts?: Maybe<Scalars['JSON']['output']>;
  /**
   * Contact info for the user associated with this participant. These fields are
   * for admin use only. If you are not a tournament admin or the participant being
   * queried, these fields will be null. Do not display this information publicly.
   */
  contactInfo?: Maybe<ContactInfo>;
  /** Email of the user, only available to admins within 18 months of tournament completion for tournament administrators. */
  email?: Maybe<Scalars['String']['output']>;
  /** Entrants associated with this Participant, if applicable */
  entrants?: Maybe<Array<Maybe<Entrant>>>;
  /** The events this participant registered for within a Tournament. */
  events?: Maybe<Array<Maybe<Event>>>;
  /** The tag that was used when the participant registered, e.g. Mang0 */
  gamerTag?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  player?: Maybe<Player>;
  /** The prefix that the user set for this Tournament, e.g. C9 */
  prefix?: Maybe<Scalars['String']['output']>;
  /** Tournament Admin viewable field. Shows details for required social connections */
  requiredConnections?: Maybe<Array<Maybe<ProfileAuthorization>>>;
  /** The user this participant is associated to. */
  user?: Maybe<User>;
  /** If this participant is verified as actually being in the tournament */
  verified?: Maybe<Scalars['Boolean']['output']>;
};


/** A participant of a tournament; either a spectator or competitor */
export type ParticipantImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};

export type ParticipantConnection = {
  __typename?: 'ParticipantConnection';
  nodes?: Maybe<Array<Maybe<Participant>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type ParticipantPageFilter = {
  checkedIn?: InputMaybe<Scalars['Boolean']['input']>;
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  gamerTag?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ids?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  incompleteTeam?: InputMaybe<Scalars['Boolean']['input']>;
  missingDeck?: InputMaybe<Scalars['Boolean']['input']>;
  notCheckedIn?: InputMaybe<Scalars['Boolean']['input']>;
  search?: InputMaybe<PaginationSearchType>;
  unpaid?: InputMaybe<Scalars['Boolean']['input']>;
};

export type ParticipantPaginationQuery = {
  filter?: InputMaybe<ParticipantPageFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** A phase in an event */
export type Phase = {
  __typename?: 'Phase';
  /** The bracket type of this phase. */
  bracketType?: Maybe<BracketType>;
  /** The Event that this phase belongs to */
  event?: Maybe<Event>;
  /** Number of phase groups in this phase */
  groupCount?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  /** Is the phase an exhibition or not. */
  isExhibition?: Maybe<Scalars['Boolean']['output']>;
  /** Name of phase e.g. Round 1 Pools */
  name?: Maybe<Scalars['String']['output']>;
  /** The number of seeds this phase contains. */
  numSeeds?: Maybe<Scalars['Int']['output']>;
  /** @deprecated Please use 'seeds' instead */
  paginatedSeeds?: Maybe<SeedConnection>;
  /** Phase groups under this phase, paginated */
  phaseGroups?: Maybe<PhaseGroupConnection>;
  /** The order of this phase within its event, following progressions: a phase comes before the phases it progresses into */
  phaseOrder?: Maybe<Scalars['Int']['output']>;
  /** Information about the progressions into this phase */
  progressingInData?: Maybe<Array<Maybe<ProgressionData>>>;
  /** Information about the progressions out of this phase */
  progressions?: Maybe<Array<Maybe<Progression>>>;
  /** Paginated seeds for this phase */
  seeds?: Maybe<SeedConnection>;
  /** Paginated sets for this Phase */
  sets?: Maybe<SetConnection>;
  /** State of the phase */
  state?: Maybe<ActivityState>;
  waves?: Maybe<Array<Maybe<Wave>>>;
};


/** A phase in an event */
export type PhasePaginatedSeedsArgs = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  query: SeedPaginationQuery;
};


/** A phase in an event */
export type PhasePhaseGroupsArgs = {
  query?: InputMaybe<PhaseGroupPageQuery>;
};


/** A phase in an event */
export type PhaseSeedsArgs = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  query: SeedPaginationQuery;
};


/** A phase in an event */
export type PhaseSetsArgs = {
  filters?: InputMaybe<SetFilters>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortType?: InputMaybe<SetSortType>;
};

/** A group within a phase */
export type PhaseGroup = {
  __typename?: 'PhaseGroup';
  /** The bracket type of this group's phase. */
  bracketType?: Maybe<BracketType>;
  /** URL for this phase groups's bracket. */
  bracketUrl?: Maybe<Scalars['String']['output']>;
  /** Unique identifier for this group within the context of its phase */
  displayIdentifier?: Maybe<Scalars['String']['output']>;
  /** For the given phase group, this is the start time of the first round that occurs in the group. */
  firstRoundTime?: Maybe<Scalars['Timestamp']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  numRounds?: Maybe<Scalars['Int']['output']>;
  /** @deprecated Please use 'seeds', which is now paginated */
  paginatedSeeds?: Maybe<SeedConnection>;
  /**
   * Paginated sets on this phaseGroup
   * @deprecated Please use 'sets', which is now paginated
   */
  paginatedSets?: Maybe<SetConnection>;
  /** The phase associated with this phase group */
  phase?: Maybe<Phase>;
  /** The progressions out of this phase group */
  progressionsOut?: Maybe<Array<Maybe<Progression>>>;
  rounds?: Maybe<Array<Maybe<Round>>>;
  seedMap?: Maybe<Scalars['JSON']['output']>;
  /** Paginated seeds for this phase group */
  seeds?: Maybe<SeedConnection>;
  /** Paginated sets on this phaseGroup */
  sets?: Maybe<SetConnection>;
  /** Paginated list of standings */
  standings?: Maybe<StandingConnection>;
  /** Unix time the group is scheduled to start. This info could also be on the wave instead. */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
  state?: Maybe<Scalars['Int']['output']>;
  tiebreakOrder?: Maybe<Scalars['JSON']['output']>;
  wave?: Maybe<Wave>;
};


/** A group within a phase */
export type PhaseGroupPaginatedSeedsArgs = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  query: SeedPaginationQuery;
};


/** A group within a phase */
export type PhaseGroupPaginatedSetsArgs = {
  filters?: InputMaybe<SetFilters>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortType?: InputMaybe<SetSortType>;
};


/** A group within a phase */
export type PhaseGroupSeedsArgs = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  query: SeedPaginationQuery;
};


/** A group within a phase */
export type PhaseGroupSetsArgs = {
  filters?: InputMaybe<SetFilters>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortType?: InputMaybe<SetSortType>;
};


/** A group within a phase */
export type PhaseGroupStandingsArgs = {
  query?: InputMaybe<StandingGroupStandingPageFilter>;
};

export type PhaseGroupConnection = {
  __typename?: 'PhaseGroupConnection';
  nodes?: Maybe<Array<Maybe<PhaseGroup>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type PhaseGroupPageQuery = {
  entrantIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  filter?: InputMaybe<PhaseGroupPageQueryFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type PhaseGroupPageQueryFilter = {
  id?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  waveId?: InputMaybe<Scalars['ID']['input']>;
};

export type PhaseGroupUpdateInput = {
  phaseGroupId: Scalars['ID']['input'];
  stationId?: InputMaybe<Scalars['ID']['input']>;
  waveId?: InputMaybe<Scalars['ID']['input']>;
};

export type PhaseUpsertInput = {
  bracketType?: InputMaybe<BracketType>;
  /** The number of pools to configure for the Phase. Only applies to brackets that support pools */
  groupCount?: InputMaybe<Scalars['Int']['input']>;
  /** The name of the Phase. For example, "Top 8" or "Pools" */
  name?: InputMaybe<Scalars['String']['input']>;
};

/** A player */
export type Player = {
  __typename?: 'Player';
  gamerTag?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  prefix?: Maybe<Scalars['String']['output']>;
  /** Published rankings from the last 3 years, at most one per ranking series */
  rankings?: Maybe<Array<Maybe<PlayerRank>>>;
  /**
   * Recent sets for this player.
   * @deprecated Use the sets field instead.
   */
  recentSets?: Maybe<Array<Maybe<Set>>>;
  /** Recent standings */
  recentStandings?: Maybe<Array<Maybe<Standing>>>;
  /** Set history for this player. */
  sets?: Maybe<SetConnection>;
  user?: Maybe<User>;
};


/** A player */
export type PlayerRankingsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  videogameId?: InputMaybe<Scalars['ID']['input']>;
};


/** A player */
export type PlayerRecentSetsArgs = {
  opponentId?: InputMaybe<Scalars['ID']['input']>;
};


/** A player */
export type PlayerRecentStandingsArgs = {
  endAt?: InputMaybe<Scalars['Timestamp']['input']>;
  excludeOfflineEvents?: InputMaybe<Scalars['Boolean']['input']>;
  excludeOnlineEvents?: InputMaybe<Scalars['Boolean']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  onlySinglesEvents?: InputMaybe<Scalars['Boolean']['input']>;
  startAt?: InputMaybe<Scalars['Timestamp']['input']>;
  videogameId?: InputMaybe<Scalars['ID']['input']>;
};


/** A player */
export type PlayerSetsArgs = {
  filters?: InputMaybe<SetFilters>;
  opponentId?: InputMaybe<Scalars['ID']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
};

/** A player's ranks */
export type PlayerRank = {
  __typename?: 'PlayerRank';
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** The player's placement on the ranking */
  rank?: Maybe<Scalars['Int']['output']>;
  title?: Maybe<Scalars['String']['output']>;
};


/** A player's ranks */
export type PlayerRankImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};

/** An OAuth ProfileAuthorization object */
export type ProfileAuthorization = {
  __typename?: 'ProfileAuthorization';
  /** The id given by the external service */
  externalId?: Maybe<Scalars['String']['output']>;
  /** The username given by the external service (including discriminator if discord) */
  externalUsername?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  stream?: Maybe<Stream>;
  /** The name of the external service providing this auth i.e. "twitch" */
  type?: Maybe<AuthorizationType>;
  url?: Maybe<Scalars['String']['output']>;
};

/** A connection between a placement in an origin phase group to a destination seed. */
export type Progression = {
  __typename?: 'Progression';
  id?: Maybe<Scalars['ID']['output']>;
  originOrder?: Maybe<Scalars['Int']['output']>;
  originPhase?: Maybe<Phase>;
  originPhaseGroup?: Maybe<PhaseGroup>;
  originPlacement?: Maybe<Scalars['Int']['output']>;
  placeholderName?: Maybe<Scalars['String']['output']>;
};

/** Data on phase progression, keyed on destination PhaseId */
export type ProgressionData = {
  __typename?: 'ProgressionData';
  /** Amount of seeds per phase group that are progressing. */
  numProgressing?: Maybe<Scalars['Int']['output']>;
  /** Origin phase ID that is the source of this progression. */
  origin?: Maybe<Scalars['Int']['output']>;
};

export type Query = {
  __typename?: 'Query';
  /** Returns the authenticated user */
  currentUser?: Maybe<User>;
  /** Returns an entrant given its id */
  entrant?: Maybe<Entrant>;
  /** Returns an event given its id or slug */
  event?: Maybe<Event>;
  /** Returns a league given its id or slug */
  league?: Maybe<League>;
  /** Paginated, filterable list of leagues */
  leagues?: Maybe<LeagueConnection>;
  /** Returns a participant given its id */
  participant?: Maybe<Participant>;
  /** Returns a phase given its id */
  phase?: Maybe<Phase>;
  /** Returns a phase group given its id */
  phaseGroup?: Maybe<PhaseGroup>;
  /** Returns a player given an id */
  player?: Maybe<Player>;
  /** Returns a phase seed given its id */
  seed?: Maybe<Seed>;
  /** Returns a set given its id */
  set?: Maybe<Set>;
  /** A shop entity */
  shop?: Maybe<Shop>;
  /** Returns an stream given its id */
  stream?: Maybe<Streams>;
  /** Returns all the stream queues for a given tournament */
  streamQueue?: Maybe<Array<Maybe<StreamQueue>>>;
  /** Returns a team given its id */
  team?: Maybe<Team>;
  /** Returns a tournament given its id or slug */
  tournament?: Maybe<Tournament>;
  /** Paginated, filterable list of tournaments */
  tournaments?: Maybe<TournamentConnection>;
  /** Returns a user given a user slug of the form user/abc123, or id */
  user?: Maybe<User>;
  /** Returns a videogame given its id */
  videogame?: Maybe<Videogame>;
  /** Returns paginated list of videogames matching the search criteria. */
  videogames?: Maybe<VideogameConnection>;
};


export type QueryEntrantArgs = {
  id: Scalars['ID']['input'];
};


export type QueryEventArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryLeagueArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryLeaguesArgs = {
  query: LeagueQuery;
};


export type QueryParticipantArgs = {
  id: Scalars['ID']['input'];
  isAdmin?: InputMaybe<Scalars['Boolean']['input']>;
};


export type QueryPhaseArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPhaseGroupArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryPlayerArgs = {
  id: Scalars['ID']['input'];
};


export type QuerySeedArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QuerySetArgs = {
  id: Scalars['ID']['input'];
};


export type QueryShopArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryStreamArgs = {
  id: Scalars['ID']['input'];
};


export type QueryStreamQueueArgs = {
  includePlayerStreams?: InputMaybe<Scalars['Boolean']['input']>;
  tournamentId: Scalars['ID']['input'];
};


export type QueryTeamArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  inviteCode?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryTournamentArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryTournamentsArgs = {
  query: TournamentQuery;
};


export type QueryUserArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryVideogameArgs = {
  id?: InputMaybe<Scalars['ID']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
};


export type QueryVideogamesArgs = {
  query: VideogameQuery;
};

/** Race specific bracket configuration */
export type RaceBracketConfig = BracketConfig & {
  __typename?: 'RaceBracketConfig';
  automaticEndTime?: Maybe<Scalars['Timestamp']['output']>;
  automaticStartTime?: Maybe<Scalars['Timestamp']['output']>;
  bracketType?: Maybe<BracketType>;
  goalTargetComparator?: Maybe<Comparator>;
  goalTargetValue?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  limitMode?: Maybe<RaceLimitMode>;
  limitValue?: Maybe<Scalars['Int']['output']>;
  raceType?: Maybe<RaceType>;
};

/** Enforces limits on the amount of allowable Race submissions */
export type RaceLimitMode =
  | 'BEST_ALL'
  | 'FIRST_ALL'
  | 'PLAYTIME';

/** Race specific match configuration */
export type RaceMatchConfig = MatchConfig & {
  __typename?: 'RaceMatchConfig';
  bracketType?: Maybe<BracketType>;
  id?: Maybe<Scalars['ID']['output']>;
  /** Can players report results? */
  playerReportingEnabled?: Maybe<Scalars['Boolean']['output']>;
  /** Accepted methods of verification that players can use */
  verificationMethods?: Maybe<Array<Maybe<MatchConfigVerificationMethod>>>;
  /** Are players required to submit verification of their reported results? */
  verificationRequired?: Maybe<Scalars['Boolean']['output']>;
};

/** Race type */
export type RaceType =
  | 'GOALS'
  | 'TIMED';

export type ResetAffectedData = {
  __typename?: 'ResetAffectedData';
  affectedPhaseGroupCount?: Maybe<Scalars['Int']['output']>;
  affectedSetCount?: Maybe<Scalars['Int']['output']>;
  affectedSets?: Maybe<Array<Maybe<Set>>>;
};

export type ResolveConflictsLockedSeedConfig = {
  eventId: Scalars['ID']['input'];
  numSeeds: Scalars['Int']['input'];
};

export type ResolveConflictsOptions = {
  lockedSeeds?: InputMaybe<Array<InputMaybe<ResolveConflictsLockedSeedConfig>>>;
};

/** A round within a phase group */
export type Round = {
  __typename?: 'Round';
  /**
   * If applicable, bestOf is the number of games
   * 									one must win a majority out of to win a set in this round
   */
  bestOf?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  /** Indicates this round's order in the phase group */
  number?: Maybe<Scalars['Int']['output']>;
  /** The time that this round is scheduled to start at */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
};

/**
 * The score that led to this standing being awarded. The meaning of this field can
 * vary by standing type and is not used for some standing types.
 */
export type Score = {
  __typename?: 'Score';
  /** Like value, but formatted for race format events. Formatted according to the race config for the front end to use. */
  displayValue?: Maybe<Scalars['String']['output']>;
  /** The name of this score. e.g. "Kills" or "Stocks" */
  label?: Maybe<Scalars['String']['output']>;
  /** The raw score value */
  value?: Maybe<Scalars['Float']['output']>;
};

/** A seed for an entrant */
export type Seed = {
  __typename?: 'Seed';
  /** Map of Participant ID to checked in boolean */
  checkedInParticipants?: Maybe<Scalars['JSON']['output']>;
  entrant?: Maybe<Entrant>;
  groupSeedNum?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  isBye?: Maybe<Scalars['Boolean']['output']>;
  phase?: Maybe<Phase>;
  phaseGroup?: Maybe<PhaseGroup>;
  placeholderName?: Maybe<Scalars['String']['output']>;
  placement?: Maybe<Scalars['Int']['output']>;
  /** The player(s) associated with this seed's entrant */
  players?: Maybe<Array<Maybe<Player>>>;
  progressionSeedId?: Maybe<Scalars['Int']['output']>;
  /** Source progression information */
  progressionSource?: Maybe<Progression>;
  seedNum?: Maybe<Scalars['Int']['output']>;
  /** Entrant's win/loss record for this standing. Scores do not include byes. */
  setRecordWithoutByes?: Maybe<Scalars['JSON']['output']>;
  standings?: Maybe<Array<Maybe<Standing>>>;
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
};


/** A seed for an entrant */
export type SeedSetRecordWithoutByesArgs = {
  phaseGroupId: Scalars['ID']['input'];
};


/** A seed for an entrant */
export type SeedStandingsArgs = {
  containerType?: InputMaybe<Scalars['String']['input']>;
};

export type SeedConnection = {
  __typename?: 'SeedConnection';
  nodes?: Maybe<Array<Maybe<Seed>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type SeedPageFilter = {
  checkInState?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  entrantName?: InputMaybe<Scalars['String']['input']>;
  eventCheckInGroupId?: InputMaybe<Scalars['ID']['input']>;
  eventId?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  phaseGroupId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  phaseId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  search?: InputMaybe<PaginationSearchType>;
};

export type SeedPaginationQuery = {
  filter?: InputMaybe<SeedPageFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** A set */
export type Set = {
  __typename?: 'Set';
  /** If setGamesType is in best of mode, this is the number of games one must win a majority out of to win the set. */
  bestOf?: Maybe<Scalars['Int']['output']>;
  /** The time this set was marked as completed */
  completedAt?: Maybe<Scalars['Timestamp']['output']>;
  /** The time this set was created */
  createdAt?: Maybe<Scalars['Timestamp']['output']>;
  displayScore?: Maybe<Scalars['String']['output']>;
  /** The source of the first entrant in this set */
  entrant1Source?: Maybe<SetEntrantSource>;
  /** The source of the second entrant in this set */
  entrant2Source?: Maybe<SetEntrantSource>;
  /** Event that this set belongs to. */
  event?: Maybe<Event>;
  /** Full round text of this set. */
  fullRoundText?: Maybe<Scalars['String']['output']>;
  game?: Maybe<Game>;
  games?: Maybe<Array<Maybe<Game>>>;
  /** Whether this set contains a placeholder entrant */
  hasPlaceholder?: Maybe<Scalars['Boolean']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  /** The letters that describe a unique identifier within the pool. Eg. F, AT */
  identifier?: Maybe<Scalars['String']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  lPlacement?: Maybe<Scalars['Int']['output']>;
  /** The progression seed that the loser of this set will be placed into (if applicable) */
  loserProgressionSeed?: Maybe<Seed>;
  /** Phase group that this Set belongs to. */
  phaseGroup?: Maybe<PhaseGroup>;
  /** The sets that are affected from resetting this set */
  resetAffectedData?: Maybe<ResetAffectedData>;
  /** The round number of the set. Negative numbers are losers bracket */
  round?: Maybe<Scalars['Int']['output']>;
  /**
   * Indicates whether the set is in best of or total games mode. This instructs
   * which field is used to figure out how many games are in this set.
   */
  setGamesType?: Maybe<Scalars['Int']['output']>;
  /** A possible spot in a set. Use this to get all entrants in a set. Use this for all bracket types (FFA, elimination, etc) */
  slots?: Maybe<Array<Maybe<SetSlot>>>;
  /** The start time of the Set. If there is no startAt time on the Set, will pull it from phaseGroup rounds configuration. */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
  startedAt?: Maybe<Scalars['Timestamp']['output']>;
  state?: Maybe<Scalars['Int']['output']>;
  /** Tournament event station for a set */
  station?: Maybe<Stations>;
  /** Tournament event stream for a set */
  stream?: Maybe<Streams>;
  /** If setGamesType is in total games mode, this defined the number of games in the set. */
  totalGames?: Maybe<Scalars['Int']['output']>;
  /** The time this set was last updated */
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Url of a VOD for this set */
  vodUrl?: Maybe<Scalars['String']['output']>;
  wPlacement?: Maybe<Scalars['Int']['output']>;
  winnerId?: Maybe<Scalars['Int']['output']>;
  /** The progression seed that the winner of this set will be placed into (if applicable) */
  winnerProgressionSeed?: Maybe<Seed>;
};


/** A set */
export type SetDisplayScoreArgs = {
  mainEntrantId?: InputMaybe<Scalars['ID']['input']>;
};


/** A set */
export type SetGameArgs = {
  orderNum: Scalars['Int']['input'];
};


/** A set */
export type SetImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** A set */
export type SetSlotsArgs = {
  includeByes?: InputMaybe<Scalars['Boolean']['input']>;
};

export type SetConnection = {
  __typename?: 'SetConnection';
  nodes?: Maybe<Array<Maybe<Set>>>;
  pageInfo?: Maybe<PageInfo>;
};

/**
 * Describes a source for an entrant in a set. Generally the source is either from
 * a winner/loser of a set in this phase group, or a seed if this is a progression
 */
export type SetEntrantSource = {
  __typename?: 'SetEntrantSource';
  /** The condition of this source. e.g. winner, loser, etc. */
  condition?: Maybe<Scalars['String']['output']>;
  /** Human readable string for the condition. e.g. "Winner of Set #1234" or "Seed #1" */
  conditionString?: Maybe<Scalars['String']['output']>;
  /** The type of this source. e.g. set, seed */
  type: Scalars['String']['output'];
  /** The ID of the type of this source. e.g. set ID, seed ID, etc. */
  typeId?: Maybe<Scalars['ID']['output']>;
};

/** Filter Sets by geographical constraints. */
export type SetFilterLocation = {
  /** Only return Sets in this country. Expects a valid two-letter country code */
  country?: InputMaybe<Scalars['String']['input']>;
  distanceFrom?: InputMaybe<SetFilterLocationDistanceFrom>;
  /** Only return Sets in this state. Only applicable to US states */
  state?: InputMaybe<Scalars['String']['input']>;
};

/** Only return Sets that are a certain distance away from a specified point */
export type SetFilterLocationDistanceFrom = {
  /** Point at which to perform distance calculation */
  point?: InputMaybe<SetFilterLocationDistanceFromPoint>;
  /** Distance from the point to include results in */
  radius?: InputMaybe<Scalars['String']['input']>;
};

export type SetFilterLocationDistanceFromPoint = {
  lat?: InputMaybe<Scalars['Float']['input']>;
  lon?: InputMaybe<Scalars['Float']['input']>;
};

export type SetFilters = {
  /** Only return Sets for these Entrants */
  entrantIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets for this Entrant size. For example, to fetch 1v1 Sets only, filter by an entrantSize of 1 */
  entrantSize?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  /** Only return Sets in these Events */
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets that have an attached VOD */
  hasVod?: InputMaybe<Scalars['Boolean']['input']>;
  /** Do not return empty Sets. For example, set this to true to filter out sets that are waiting for progressions. */
  hideEmpty?: InputMaybe<Scalars['Boolean']['input']>;
  /** Only return Sets that are in an Online event. If omitted, Sets for both online and offline Events are returned */
  isEventOnline?: InputMaybe<Scalars['Boolean']['input']>;
  /** Only return Sets in certain geographical areas. */
  location?: InputMaybe<SetFilterLocation>;
  /** Only return Sets for these Participants */
  participantIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets in these PhaseGroups */
  phaseGroupIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets in these Phases */
  phaseIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets for these Players */
  playerIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets for these Rounds */
  roundNumber?: InputMaybe<Scalars['Int']['input']>;
  /** Return sets that contain a bye */
  showByes?: InputMaybe<Scalars['Boolean']['input']>;
  /** Only returns Sets that are in these states */
  state?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  /** Only return Sets that are assigned to these Station IDs */
  stationIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return Sets that are assigned to these Station numbers */
  stationNumbers?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
  /** Only return Sets in these Tournaments */
  tournamentIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /** Only return sets created or updated since this timestamp */
  updatedAfter?: InputMaybe<Scalars['Timestamp']['input']>;
};

/** A slot in a set where a seed currently or will eventually exist in order to participate in the set. */
export type SetSlot = {
  __typename?: 'SetSlot';
  entrant?: Maybe<Entrant>;
  id?: Maybe<Scalars['ID']['output']>;
  /** Pairs with prereqType, is the ID of the prereq. */
  prereqId?: Maybe<Scalars['String']['output']>;
  /** Given a set prereq type, defines the placement required in the origin set to end up in this slot. */
  prereqPlacement?: Maybe<Scalars['Int']['output']>;
  /** Describes where the entity in this slot comes from. */
  prereqType?: Maybe<Scalars['String']['output']>;
  seed?: Maybe<Seed>;
  /** The index of the slot. Unique per set. */
  slotIndex?: Maybe<Scalars['Int']['output']>;
  /** The standing within this set for the seed currently assigned to this slot. */
  standing?: Maybe<Standing>;
};

/** Different sort type configurations used when displaying multiple sets */
export type SetSortType =
  /** Sets are sorted in the suggested order that they be called to be played. The order of completed sets is reversed. */
  | 'CALL_ORDER'
  /** Sets are sorted by relevancy dependent on the state and progress of the event. */
  | 'MAGIC'
  /** Sets will not be sorted. */
  | 'NONE'
  /** Sets are sorted in the order that they were started. */
  | 'RECENT'
  /** Sets sorted by round and identifier */
  | 'ROUND'
  /** Deprecated. This is equivalent to CALL_ORDER */
  | 'STANDARD';

/** A shop */
export type Shop = {
  __typename?: 'Shop';
  id?: Maybe<Scalars['ID']['output']>;
  levels?: Maybe<ShopLevelConnection>;
  messages?: Maybe<ShopOrderMessageConnection>;
  name?: Maybe<Scalars['String']['output']>;
  slug?: Maybe<Scalars['String']['output']>;
  url?: Maybe<Scalars['String']['output']>;
};


/** A shop */
export type ShopLevelsArgs = {
  query?: InputMaybe<ShopLevelsQuery>;
};


/** A shop */
export type ShopMessagesArgs = {
  query?: InputMaybe<ShopOrderMessagesQuery>;
};

/** A shop level */
export type ShopLevel = {
  __typename?: 'ShopLevel';
  currAmount?: Maybe<Scalars['Float']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  goalAmount?: Maybe<Scalars['Float']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Scalars['JSON']['output']>;
  name?: Maybe<Scalars['String']['output']>;
};

export type ShopLevelConnection = {
  __typename?: 'ShopLevelConnection';
  nodes?: Maybe<Array<Maybe<ShopLevel>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type ShopLevelsQuery = {
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** The message and player info for a shop order */
export type ShopOrderMessage = {
  __typename?: 'ShopOrderMessage';
  /** The player's gamertag. Returns null if anonymous message type */
  gamertag?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  /** The order message */
  message?: Maybe<Scalars['String']['output']>;
  /** The player's name. Returns null unless name & tag display is selected */
  name?: Maybe<Scalars['String']['output']>;
  /** The player who left the comment */
  player?: Maybe<Player>;
  /** The total order amount */
  total?: Maybe<Scalars['Float']['output']>;
};

export type ShopOrderMessageConnection = {
  __typename?: 'ShopOrderMessageConnection';
  nodes?: Maybe<Array<Maybe<ShopOrderMessage>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type ShopOrderMessagesQuery = {
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** Represents the name of the third-party social service (e.g Twitter) for OAuth */
export type SocialConnectionType =
  | 'DISCORD'
  | 'MIXER'
  | 'TWITCH'
  | 'TWITTER'
  | 'XBOX';

/** Video Stage */
export type Stage = {
  __typename?: 'Stage';
  id?: Maybe<Scalars['ID']['output']>;
  /** Stage name */
  name?: Maybe<Scalars['String']['output']>;
};

/** A standing indicates the placement of something within a container. */
export type Standing = {
  __typename?: 'Standing';
  /**
   * The containing entity that contextualizes this standing. Event standings, for
   * example, represent an entrant's standing in the entire event vs. Set standings
   * which is an entrant's standing in only a single set within an event.
   */
  container?: Maybe<StandingContainer>;
  /** If the entity this standing is assigned to can be resolved into an entrant, this will provide the entrant. */
  entrant?: Maybe<Entrant>;
  id?: Maybe<Scalars['ID']['output']>;
  isFinal?: Maybe<Scalars['Boolean']['output']>;
  /** Metadata that goes along with this standing. Can take on different forms based on standing group type and settings. */
  metadata?: Maybe<Scalars['JSON']['output']>;
  placement?: Maybe<Scalars['Int']['output']>;
  /** The player(s) tied to this standing's entity */
  player?: Maybe<Player>;
  /** Entrant's win/loss record for this standing */
  setRecordWithoutByes?: Maybe<Scalars['JSON']['output']>;
  /** @deprecated The "placement" field is identical and will eventually replace "standing" */
  standing?: Maybe<Scalars['Int']['output']>;
  stats?: Maybe<StandingStats>;
  totalPoints?: Maybe<Scalars['Float']['output']>;
};

export type StandingConnection = {
  __typename?: 'StandingConnection';
  nodes?: Maybe<Array<Maybe<Standing>>>;
  pageInfo?: Maybe<PageInfo>;
};

/** The containing entity that this standing is for */
export type StandingContainer = Event | PhaseGroup | Set | Tournament;

export type StandingGroupStandingPageFilter = {
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type StandingPageFilter = {
  id?: InputMaybe<Scalars['ID']['input']>;
  ids?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  search?: InputMaybe<PaginationSearchType>;
};

export type StandingPaginationQuery = {
  filter?: InputMaybe<StandingPageFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** Any stats related to this standing. This type is experimental and very likely to change in the future. */
export type StandingStats = {
  __typename?: 'StandingStats';
  score?: Maybe<Score>;
};

export type StationFilter = {
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
};

export type StationUpsertInput = {
  clusterId?: InputMaybe<Scalars['ID']['input']>;
  number: Scalars['Int']['input'];
};

/** Stations, such as a stream setup, at an event */
export type Stations = {
  __typename?: 'Stations';
  canAutoAssign?: Maybe<Scalars['Boolean']['output']>;
  clusterNumber?: Maybe<Scalars['String']['output']>;
  clusterPrefix?: Maybe<Scalars['Int']['output']>;
  enabled?: Maybe<Scalars['Boolean']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  identifier?: Maybe<Scalars['Int']['output']>;
  numSetups?: Maybe<Scalars['Int']['output']>;
  number?: Maybe<Scalars['Int']['output']>;
  prefix?: Maybe<Scalars['String']['output']>;
  queue?: Maybe<Scalars['JSON']['output']>;
  queueDepth?: Maybe<Scalars['Int']['output']>;
  state?: Maybe<Scalars['Int']['output']>;
  /** Tournament event stream for a station */
  stream?: Maybe<Streams>;
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
};

export type StationsConnection = {
  __typename?: 'StationsConnection';
  nodes?: Maybe<Array<Maybe<Stations>>>;
  pageInfo?: Maybe<PageInfo>;
};

/** A Stream object */
export type Stream = {
  __typename?: 'Stream';
  id?: Maybe<Scalars['ID']['output']>;
  /** Whether the stream is currently live. May be slightly delayed. */
  isOnline?: Maybe<Scalars['Boolean']['output']>;
  /** The name of the stream */
  name?: Maybe<Scalars['String']['output']>;
  /** The name of the external service providing this auth i.e. "twitch" */
  type?: Maybe<StreamType>;
};

/** A Stream queue object */
export type StreamQueue = {
  __typename?: 'StreamQueue';
  id?: Maybe<Scalars['String']['output']>;
  /** The sets on the stream */
  sets?: Maybe<Array<Maybe<Set>>>;
  /** The stream on the queue */
  stream?: Maybe<Streams>;
};

/** Represents the source of a stream */
export type StreamSource =
  /** Stream is on smashcast.tv channel */
  | 'HITBOX'
  /** Stream is on a stream.me channel */
  | 'STREAMME'
  /** Stream is on twitch.tv channel */
  | 'TWITCH'
  /** Stream is on a youtube.com channel */
  | 'YOUTUBE';

/** Represents the type of stream service */
export type StreamType =
  | 'TWITCH'
  | 'YOUTUBE';

/** Tournament Stream */
export type Streams = {
  __typename?: 'Streams';
  enabled?: Maybe<Scalars['Boolean']['output']>;
  followerCount?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  isOnline?: Maybe<Scalars['Boolean']['output']>;
  numSetups?: Maybe<Scalars['Int']['output']>;
  parentStreamId?: Maybe<Scalars['Int']['output']>;
  shortName?: Maybe<Scalars['String']['output']>;
  streamGame?: Maybe<Scalars['String']['output']>;
  streamId?: Maybe<Scalars['String']['output']>;
  streamLogo?: Maybe<Scalars['String']['output']>;
  streamName?: Maybe<Scalars['String']['output']>;
  streamSource?: Maybe<StreamSource>;
  streamStatus?: Maybe<Scalars['String']['output']>;
  streamType?: Maybe<Scalars['Int']['output']>;
  streamTypeId?: Maybe<Scalars['Int']['output']>;
};

/** A team, either at the global level or within the context of an event */
export type Team = {
  /** Uniquely identifying token for team. Same as the hashed part of the slug */
  discriminator?: Maybe<Scalars['String']['output']>;
  /** @deprecated Use the entrant field off the EventTeam type */
  entrant?: Maybe<Entrant>;
  /** @deprecated Use the event field off the EventTeam type */
  event?: Maybe<Event>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  members?: Maybe<Array<Maybe<TeamMember>>>;
  name?: Maybe<Scalars['String']['output']>;
};


/** A team, either at the global level or within the context of an event */
export type TeamImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** A team, either at the global level or within the context of an event */
export type TeamMembersArgs = {
  status?: InputMaybe<Array<InputMaybe<TeamMemberStatus>>>;
};

/** A set of actions available for a team to take */
export type TeamActionSet = ActionSet & {
  __typename?: 'TeamActionSet';
  id?: Maybe<Scalars['ID']['output']>;
};

export type TeamConnection = {
  __typename?: 'TeamConnection';
  nodes?: Maybe<Array<Maybe<Team>>>;
  pageInfo?: Maybe<PageInfo>;
};

/** A member of a team */
export type TeamMember = {
  __typename?: 'TeamMember';
  id?: Maybe<Scalars['ID']['output']>;
  isAlternate?: Maybe<Scalars['Boolean']['output']>;
  isCaptain?: Maybe<Scalars['Boolean']['output']>;
  /** The type of the team member */
  memberType?: Maybe<TeamMemberType>;
  participant?: Maybe<Participant>;
  player?: Maybe<Player>;
  /** The status of the team member */
  status?: Maybe<TeamMemberStatus>;
};

/** Membership status of a team member */
export type TeamMemberStatus =
  | 'ACCEPTED'
  | 'ALUM'
  | 'HIATUS'
  | 'INVITED'
  | 'OPEN_SPOT'
  | 'REQUEST'
  | 'UNKNOWN';

/** Membership type of a team member */
export type TeamMemberType =
  | 'PLAYER'
  | 'STAFF';

export type TeamPaginationFilter = {
  eventId?: InputMaybe<Scalars['ID']['input']>;
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  eventState?: InputMaybe<ActivityState>;
  globalTeamId?: InputMaybe<Scalars['ID']['input']>;
  isLeague?: InputMaybe<Scalars['Boolean']['input']>;
  maxEntrantCount?: InputMaybe<Scalars['Int']['input']>;
  memberStatus?: InputMaybe<Array<InputMaybe<TeamMemberStatus>>>;
  minEntrantCount?: InputMaybe<Scalars['Int']['input']>;
  past?: InputMaybe<Scalars['Boolean']['input']>;
  rosterComplete?: InputMaybe<Scalars['Boolean']['input']>;
  rosterIncomplete?: InputMaybe<Scalars['Boolean']['input']>;
  search?: InputMaybe<PaginationSearchType>;
  tournamentId?: InputMaybe<Scalars['ID']['input']>;
  type?: InputMaybe<Scalars['Int']['input']>;
  upcoming?: InputMaybe<Scalars['Boolean']['input']>;
  videogameId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type TeamPaginationQuery = {
  filter?: InputMaybe<TeamPaginationFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** Team roster size requirements */
export type TeamRosterSize = {
  __typename?: 'TeamRosterSize';
  maxAlternates?: Maybe<Scalars['Int']['output']>;
  maxPlayers?: Maybe<Scalars['Int']['output']>;
  minAlternates?: Maybe<Scalars['Int']['output']>;
  minPlayers?: Maybe<Scalars['Int']['output']>;
};

export type TopGameFilter = {
  /** Array of which # top game you want to filter on.e.g. [2, 3] will filter on the 2nd and 3rd top games */
  gameNums?: InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>;
};

/** A tournament */
export type Tournament = {
  __typename?: 'Tournament';
  addrState?: Maybe<Scalars['String']['output']>;
  /** Admin-only view of admins for this tournament */
  admins?: Maybe<Array<Maybe<User>>>;
  city?: Maybe<Scalars['String']['output']>;
  countryCode?: Maybe<Scalars['String']['output']>;
  /** When the tournament was created (unix timestamp) */
  createdAt?: Maybe<Scalars['Timestamp']['output']>;
  currency?: Maybe<Scalars['String']['output']>;
  /** When the tournament ends */
  endAt?: Maybe<Scalars['Timestamp']['output']>;
  /** When does event registration close */
  eventRegistrationClosesAt?: Maybe<Scalars['Timestamp']['output']>;
  events?: Maybe<Array<Maybe<Event>>>;
  /** True if tournament has at least one offline event */
  hasOfflineEvents?: Maybe<Scalars['Boolean']['output']>;
  hasOnlineEvents?: Maybe<Scalars['Boolean']['output']>;
  hashtag?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** True if tournament has at least one online event */
  isOnline?: Maybe<Scalars['Boolean']['output']>;
  /** Is tournament registration open */
  isRegistrationOpen?: Maybe<Scalars['Boolean']['output']>;
  lat?: Maybe<Scalars['Float']['output']>;
  links?: Maybe<TournamentLinks>;
  lng?: Maybe<Scalars['Float']['output']>;
  mapsPlaceId?: Maybe<Scalars['String']['output']>;
  /** The tournament name */
  name?: Maybe<Scalars['String']['output']>;
  /** Number of attendees including spectators, if public */
  numAttendees?: Maybe<Scalars['Int']['output']>;
  /** The user who created the tournament */
  owner?: Maybe<User>;
  /** Paginated, queryable list of participants */
  participants?: Maybe<ParticipantConnection>;
  postalCode?: Maybe<Scalars['String']['output']>;
  primaryContact?: Maybe<Scalars['String']['output']>;
  primaryContactType?: Maybe<Scalars['String']['output']>;
  /** Publishing settings for this tournament */
  publishing?: Maybe<Scalars['JSON']['output']>;
  /** When does registration for the tournament end */
  registrationClosesAt?: Maybe<Scalars['Timestamp']['output']>;
  rules?: Maybe<Scalars['String']['output']>;
  /** The short slug used to form the url */
  shortSlug?: Maybe<Scalars['String']['output']>;
  /** The slug used to form the url */
  slug?: Maybe<Scalars['String']['output']>;
  /** When the tournament Starts */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
  /** State of the tournament, can be ActivityState::CREATED, ActivityState::ACTIVE, or ActivityState::COMPLETED */
  state?: Maybe<Scalars['Int']['output']>;
  stations?: Maybe<StationsConnection>;
  streamQueue?: Maybe<Array<Maybe<StreamQueue>>>;
  streams?: Maybe<Array<Maybe<Streams>>>;
  /** When is the team creation deadline */
  teamCreationClosesAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Paginated, queryable list of teams */
  teams?: Maybe<TeamConnection>;
  /** The timezone of the tournament */
  timezone?: Maybe<Scalars['String']['output']>;
  /** The type of tournament from TournamentType */
  tournamentType?: Maybe<Scalars['Int']['output']>;
  /** When the tournament was last modified (unix timestamp) */
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
  /** Build Tournament URL */
  url?: Maybe<Scalars['String']['output']>;
  venueAddress?: Maybe<Scalars['String']['output']>;
  venueName?: Maybe<Scalars['String']['output']>;
  /** List of all waves in this tournament */
  waves?: Maybe<Array<Maybe<Wave>>>;
};


/** A tournament */
export type TournamentAdminsArgs = {
  roles?: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


/** A tournament */
export type TournamentEventsArgs = {
  filter?: InputMaybe<EventFilter>;
  limit?: InputMaybe<Scalars['Int']['input']>;
};


/** A tournament */
export type TournamentImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** A tournament */
export type TournamentParticipantsArgs = {
  isAdmin?: InputMaybe<Scalars['Boolean']['input']>;
  query: ParticipantPaginationQuery;
};


/** A tournament */
export type TournamentStationsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  perPage?: InputMaybe<Scalars['Int']['input']>;
};


/** A tournament */
export type TournamentTeamsArgs = {
  query: TeamPaginationQuery;
};


/** A tournament */
export type TournamentUrlArgs = {
  relative?: InputMaybe<Scalars['Boolean']['input']>;
  tab?: InputMaybe<Scalars['String']['input']>;
};

export type TournamentConnection = {
  __typename?: 'TournamentConnection';
  nodes?: Maybe<Array<Maybe<Tournament>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type TournamentLinks = {
  __typename?: 'TournamentLinks';
  discord?: Maybe<Scalars['String']['output']>;
  facebook?: Maybe<Scalars['String']['output']>;
};

export type TournamentLocationFilter = {
  /** e.g. 50mi */
  distance?: InputMaybe<Scalars['String']['input']>;
  /** Latitude, Longitude */
  distanceFrom?: InputMaybe<Scalars['String']['input']>;
};

export type TournamentPageFilter = {
  activeShops?: InputMaybe<Scalars['Boolean']['input']>;
  addrState?: InputMaybe<Scalars['String']['input']>;
  afterDate?: InputMaybe<Scalars['Timestamp']['input']>;
  beforeDate?: InputMaybe<Scalars['Timestamp']['input']>;
  computedUpdatedAt?: InputMaybe<Scalars['Timestamp']['input']>;
  countryCode?: InputMaybe<Scalars['String']['input']>;
  hasBannerImages?: InputMaybe<Scalars['Boolean']['input']>;
  hasOnlineEvents?: InputMaybe<Scalars['Boolean']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  ids?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  /**
   * If true, filter to only tournaments the currently authed user has a role on.
   * On the public API the token needs the tournament.manager or
   * tournament.reporter scope (personal tokens are exempt).
   */
  isCurrentUserAdmin?: InputMaybe<Scalars['Boolean']['input']>;
  isFeatured?: InputMaybe<Scalars['Boolean']['input']>;
  isLeague?: InputMaybe<Scalars['Boolean']['input']>;
  location?: InputMaybe<TournamentLocationFilter>;
  name?: InputMaybe<Scalars['String']['input']>;
  /** ID of the user that owns this tournament. */
  ownerId?: InputMaybe<Scalars['ID']['input']>;
  past?: InputMaybe<Scalars['Boolean']['input']>;
  publiclySearchable?: InputMaybe<Scalars['Boolean']['input']>;
  published?: InputMaybe<Scalars['Boolean']['input']>;
  regOpen?: InputMaybe<Scalars['Boolean']['input']>;
  sortByScore?: InputMaybe<Scalars['Boolean']['input']>;
  staffPicks?: InputMaybe<Scalars['Boolean']['input']>;
  topGames?: InputMaybe<TopGameFilter>;
  upcoming?: InputMaybe<Scalars['Boolean']['input']>;
  venueName?: InputMaybe<Scalars['String']['input']>;
  videogameIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type TournamentPaginationSort =
  | 'computedUpdatedAt'
  | 'endAt'
  | 'eventRegistrationClosesAt'
  | 'startAt';

export type TournamentQuery = {
  filter?: InputMaybe<TournamentPageFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sort?: InputMaybe<TournamentPaginationSort>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type TournamentRegistrationInput = {
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type UpdatePhaseSeedInfo = {
  phaseGroupId?: InputMaybe<Scalars['ID']['input']>;
  seedId: Scalars['ID']['input'];
  seedNum: Scalars['ID']['input'];
};

export type UpdatePhaseSeedingOptions = {
  /** Validate that seedMapping exactly accounts for all entrants in the phase */
  strictMode?: InputMaybe<Scalars['Boolean']['input']>;
};

/** A user */
export type User = {
  __typename?: 'User';
  /** Authorizations to external services (i.e. Twitch, Twitter) */
  authorizations?: Maybe<Array<Maybe<ProfileAuthorization>>>;
  bio?: Maybe<Scalars['String']['output']>;
  /** Public facing user birthday that respects user publishing settings */
  birthday?: Maybe<Scalars['String']['output']>;
  /** Uniquely identifying token for user. Same as the hashed part of the slug */
  discriminator?: Maybe<Scalars['String']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  /** Events this user has competed in */
  events?: Maybe<EventConnection>;
  genderPronoun?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  /** Leagues this user has competed in */
  leagues?: Maybe<LeagueConnection>;
  /** Public location info for this user */
  location?: Maybe<Address>;
  /** Public facing user name that respects user publishing settings */
  name?: Maybe<Scalars['String']['output']>;
  /** player for user */
  player?: Maybe<Player>;
  slug?: Maybe<Scalars['String']['output']>;
  /** Tournaments this user is organizing or competing in */
  tournaments?: Maybe<TournamentConnection>;
};


/** A user */
export type UserAuthorizationsArgs = {
  types?: InputMaybe<Array<InputMaybe<SocialConnectionType>>>;
};


/** A user */
export type UserEventsArgs = {
  query?: InputMaybe<UserEventsPaginationQuery>;
};


/** A user */
export type UserImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};


/** A user */
export type UserLeaguesArgs = {
  query?: InputMaybe<UserLeaguesPaginationQuery>;
};


/** A user */
export type UserTournamentsArgs = {
  query?: InputMaybe<UserTournamentsPaginationQuery>;
};

export type UserEventsPaginationFilter = {
  eventType?: InputMaybe<Scalars['Int']['input']>;
  location?: InputMaybe<LocationFilterType>;
  maxEntrantCount?: InputMaybe<Scalars['Int']['input']>;
  minEntrantCount?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<PaginationSearchType>;
  videogameId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type UserEventsPaginationQuery = {
  filter?: InputMaybe<UserEventsPaginationFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type UserLeaguesPaginationFilter = {
  past?: InputMaybe<Scalars['Boolean']['input']>;
  search?: InputMaybe<PaginationSearchType>;
  upcoming?: InputMaybe<Scalars['Boolean']['input']>;
  videogameId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type UserLeaguesPaginationQuery = {
  filter?: InputMaybe<UserLeaguesPaginationFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

export type UserTournamentsPaginationFilter = {
  excludeId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  past?: InputMaybe<Scalars['Boolean']['input']>;
  search?: InputMaybe<PaginationSearchType>;
  tournamentView?: InputMaybe<Scalars['String']['input']>;
  upcoming?: InputMaybe<Scalars['Boolean']['input']>;
  videogameId?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
};

export type UserTournamentsPaginationQuery = {
  filter?: InputMaybe<UserTournamentsPaginationFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** A videogame */
export type Videogame = {
  __typename?: 'Videogame';
  /** All characters for this videogame */
  characters?: Maybe<Array<Maybe<Character>>>;
  displayName?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['ID']['output']>;
  images?: Maybe<Array<Maybe<Image>>>;
  name?: Maybe<Scalars['String']['output']>;
  slug?: Maybe<Scalars['String']['output']>;
  /** All stages for this videogame */
  stages?: Maybe<Array<Maybe<Stage>>>;
};


/** A videogame */
export type VideogameImagesArgs = {
  type?: InputMaybe<Scalars['String']['input']>;
};

export type VideogameConnection = {
  __typename?: 'VideogameConnection';
  nodes?: Maybe<Array<Maybe<Videogame>>>;
  pageInfo?: Maybe<PageInfo>;
};

export type VideogamePageFilter = {
  forUser?: InputMaybe<Scalars['ID']['input']>;
  id?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type VideogameQuery = {
  filter?: InputMaybe<VideogamePageFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  /** How many nodes to return for the page. Maximum value of 512 */
  perPage?: InputMaybe<Scalars['Int']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
};

/** A wave in a tournament */
export type Wave = {
  __typename?: 'Wave';
  id?: Maybe<Scalars['ID']['output']>;
  /** The Wave Identifier */
  identifier?: Maybe<Scalars['String']['output']>;
  /** Unix time the wave is scheduled to start. */
  startAt?: Maybe<Scalars['Timestamp']['output']>;
};

export type WaveUpsertInput = {
  endAt: Scalars['Timestamp']['input'];
  identifier: Scalars['String']['input'];
  startAt: Scalars['Timestamp']['input'];
};

export type PredictionEventMetaQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type PredictionEventMetaQuery = { __typename?: 'Query', event?: { __typename?: 'Event', name?: string | null, state?: ActivityState | null, startAt?: any | null, numEntrants?: number | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, timezone?: string | null, url?: string | null, images?: Array<{ __typename?: 'Image', url?: string | null, type?: string | null } | null> | null } | null, teamRosterSize?: { __typename?: 'TeamRosterSize', maxPlayers?: number | null } | null, phases?: Array<{ __typename?: 'Phase', id?: string | null, phaseOrder?: number | null, numSeeds?: number | null } | null> | null } | null };

export type PlayerFallbackCharacterQueryVariables = Exact<{
  entrantId: Scalars['ID']['input'];
  videogameId: Scalars['ID']['input'];
  limit: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type PlayerFallbackCharacterQuery = { __typename?: 'Query', entrant?: { __typename?: 'Entrant', participants?: Array<{ __typename?: 'Participant', player?: { __typename?: 'Player', id?: string | null, recentStandings?: Array<{ __typename?: 'Standing', entrant?: { __typename?: 'Entrant', id?: string | null, paginatedSets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null } | null> | null } | null } | null> | null } | null };

export type PlayerTournamentResultsQueryVariables = Exact<{
  entrantId: Scalars['ID']['input'];
  videogameId?: InputMaybe<Scalars['ID']['input']>;
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type PlayerTournamentResultsQuery = { __typename?: 'Query', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, event?: { __typename?: 'Event', state?: ActivityState | null } | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null, setRecordWithoutByes?: any | null } | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null, player?: { __typename?: 'Player', id?: string | null, rankings?: Array<{ __typename?: 'PlayerRank', rank?: number | null, title?: string | null } | null> | null } | null, user?: { __typename?: 'User', images?: Array<{ __typename?: 'Image', url?: string | null, type?: string | null } | null> | null, location?: { __typename?: 'Address', country?: string | null } | null } | null } | null> | null, paginatedSets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null, total?: number | null } | null, nodes?: Array<{ __typename?: 'Set', id?: string | null, round?: number | null, fullRoundText?: string | null, winnerId?: number | null, startAt?: any | null, completedAt?: any | null, displayScore?: string | null, phaseGroup?: { __typename?: 'PhaseGroup', phase?: { __typename?: 'Phase', id?: string | null, name?: string | null, phaseOrder?: number | null } | null } | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null } | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null, player?: { __typename?: 'Player', id?: string | null, rankings?: Array<{ __typename?: 'PlayerRank', rank?: number | null, title?: string | null } | null> | null } | null, user?: { __typename?: 'User', location?: { __typename?: 'Address', country?: string | null } | null } | null } | null> | null } | null } | null> | null, games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', entrant?: { __typename?: 'Entrant', id?: string | null } | null, character?: { __typename?: 'Character', id?: string | null, name?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null };

export type ResultsEventMetaQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type ResultsEventMetaQuery = { __typename?: 'Query', event?: { __typename?: 'Event', name?: string | null, state?: ActivityState | null, startAt?: any | null, numEntrants?: number | null, videogame?: { __typename?: 'Videogame', id?: string | null } | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, countryCode?: string | null, timezone?: string | null, url?: string | null, images?: Array<{ __typename?: 'Image', url?: string | null, type?: string | null } | null> | null } | null, teamRosterSize?: { __typename?: 'TeamRosterSize', maxPlayers?: number | null } | null, phases?: Array<{ __typename?: 'Phase', id?: string | null, phaseOrder?: number | null, numSeeds?: number | null } | null> | null } | null };

export type EventStandingsQueryVariables = Exact<{
  slug: Scalars['String']['input'];
  playerCount: Scalars['Int']['input'];
}>;


export type EventStandingsQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, name?: string | null, state?: ActivityState | null, startAt?: any | null, videogame?: { __typename?: 'Videogame', id?: string | null } | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, addrState?: string | null, city?: string | null, countryCode?: string | null, timezone?: string | null, url?: string | null, images?: Array<{ __typename?: 'Image', url?: string | null, type?: string | null, id?: string | null } | null> | null } | null, teamRosterSize?: { __typename?: 'TeamRosterSize', maxPlayers?: number | null, minPlayers?: number | null } | null, entrants?: { __typename?: 'EntrantConnection', pageInfo?: { __typename?: 'PageInfo', total?: number | null } | null } | null, phases?: Array<{ __typename?: 'Phase', id?: string | null, numSeeds?: number | null, bracketType?: BracketType | null, groupCount?: number | null } | null> | null, standings?: { __typename?: 'StandingConnection', pageInfo?: { __typename?: 'PageInfo', total?: number | null } | null, nodes?: Array<{ __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null, entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, participants?: Array<{ __typename?: 'Participant', id?: string | null, gamerTag?: string | null, prefix?: string | null, user?: { __typename?: 'User', id?: string | null, authorizations?: Array<{ __typename?: 'ProfileAuthorization', id?: string | null, externalId?: string | null, externalUsername?: string | null } | null> | null, location?: { __typename?: 'Address', country?: string | null, countryId?: number | null } | null } | null } | null> | null } | null, player?: { __typename?: 'Player', gamerTag?: string | null, prefix?: string | null, user?: { __typename?: 'User', id?: string | null, authorizations?: Array<{ __typename?: 'ProfileAuthorization', id?: string | null, externalId?: string | null, externalUsername?: string | null } | null> | null, location?: { __typename?: 'Address', country?: string | null, countryId?: number | null } | null } | null } | null } | null> | null } | null } | null };

export type EntrantsSetsQueryVariables = Exact<{
  a: Scalars['ID']['input'];
  b: Scalars['ID']['input'];
  c: Scalars['ID']['input'];
  d: Scalars['ID']['input'];
  hasB: Scalars['Boolean']['input'];
  hasC: Scalars['Boolean']['input'];
  hasD: Scalars['Boolean']['input'];
}>;


export type EntrantsSetsQuery = { __typename?: 'Query', a?: { __typename?: 'Entrant', id?: string | null, paginatedSets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null, participant?: { __typename?: 'Participant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null, b?: { __typename?: 'Entrant', id?: string | null, paginatedSets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null, participant?: { __typename?: 'Participant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null, c?: { __typename?: 'Entrant', id?: string | null, paginatedSets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null, participant?: { __typename?: 'Participant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null, d?: { __typename?: 'Entrant', id?: string | null, paginatedSets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null, participant?: { __typename?: 'Participant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null };

export type RecapEventsQueryVariables = Exact<{
  slug: Scalars['String']['input'];
  userId: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  videogameIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>> | InputMaybe<Scalars['ID']['input']>>;
}>;


export type RecapEventsQuery = { __typename?: 'Query', user?: { __typename?: 'User', id?: string | null, events?: { __typename?: 'EventConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Event', id?: string | null, name?: string | null, type?: number | null, startAt?: any | null, numEntrants?: number | null, isOnline?: boolean | null, state?: ActivityState | null, userEntrant?: { __typename?: 'Entrant', id?: string | null, initialSeedNum?: number | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null } | null } | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, city?: string | null, countryCode?: string | null, timezone?: string | null, lat?: number | null, lng?: number | null, endAt?: any | null, images?: Array<{ __typename?: 'Image', url?: string | null } | null> | null } | null } | null> | null } | null } | null };

export type RecapSetEventsQueryVariables = Exact<{
  playerId: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  updatedAfter: Scalars['Timestamp']['input'];
}>;


export type RecapSetEventsQuery = { __typename?: 'Query', player?: { __typename?: 'Player', id?: string | null, sets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Set', event?: { __typename?: 'Event', id?: string | null, videogame?: { __typename?: 'Videogame', id?: string | null } | null } | null } | null> | null } | null } | null };

export type RecapEventQueryVariables = Exact<{
  eventId: Scalars['ID']['input'];
  userId: Scalars['ID']['input'];
}>;


export type RecapEventQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, name?: string | null, type?: number | null, startAt?: any | null, numEntrants?: number | null, isOnline?: boolean | null, state?: ActivityState | null, userEntrant?: { __typename?: 'Entrant', id?: string | null, initialSeedNum?: number | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null } | null } | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, city?: string | null, countryCode?: string | null, timezone?: string | null, lat?: number | null, lng?: number | null, endAt?: any | null, images?: Array<{ __typename?: 'Image', url?: string | null } | null> | null } | null } | null };

export type RecapPlayerQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type RecapPlayerQuery = { __typename?: 'Query', user?: { __typename?: 'User', id?: string | null, slug?: string | null, images?: Array<{ __typename?: 'Image', url?: string | null } | null> | null, player?: { __typename?: 'Player', id?: string | null, gamerTag?: string | null } | null } | null };

export type RecapSetsQueryVariables = Exact<{
  playerId: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>> | InputMaybe<Scalars['ID']['input']>>;
}>;


export type RecapSetsQuery = { __typename?: 'Query', player?: { __typename?: 'Player', id?: string | null, sets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', total?: number | null } | null, nodes?: Array<{ __typename?: 'Set', id?: string | null, winnerId?: number | null, displayScore?: string | null, completedAt?: any | null, fullRoundText?: string | null, event?: { __typename?: 'Event', id?: string | null } | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, participants?: Array<{ __typename?: 'Participant', player?: { __typename?: 'Player', id?: string | null, gamerTag?: string | null } | null } | null> | null } | null } | null> | null } | null> | null } | null } | null };

export type RecapSetPicksQueryVariables = Exact<{
  playerId: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>> | InputMaybe<Scalars['ID']['input']>>;
}>;


export type RecapSetPicksQuery = { __typename?: 'Query', player?: { __typename?: 'Player', id?: string | null, sets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', id?: string | null, games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null };

export type EventEntrantsPhaseSeedsQueryVariables = Exact<{
  phaseId: Scalars['ID']['input'];
  perPage: Scalars['Int']['input'];
  page: Scalars['Int']['input'];
}>;


export type EventEntrantsPhaseSeedsQuery = { __typename?: 'Query', phase?: { __typename?: 'Phase', seeds?: { __typename?: 'SeedConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Seed', seedNum?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null, user?: { __typename?: 'User', location?: { __typename?: 'Address', country?: string | null } | null } | null } | null> | null } | null } | null> | null } | null } | null };

export type EventEntrantsPageQueryVariables = Exact<{
  slug: Scalars['String']['input'];
  perPage: Scalars['Int']['input'];
  page: Scalars['Int']['input'];
}>;


export type EventEntrantsPageQuery = { __typename?: 'Query', event?: { __typename?: 'Event', entrants?: { __typename?: 'EntrantConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null, user?: { __typename?: 'User', location?: { __typename?: 'Address', country?: string | null } | null } | null } | null> | null } | null> | null } | null } | null };

export type EventTopSeedsQueryVariables = Exact<{
  phaseId: Scalars['ID']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type EventTopSeedsQuery = { __typename?: 'Query', phase?: { __typename?: 'Phase', id?: string | null, seeds?: { __typename?: 'SeedConnection', nodes?: Array<{ __typename?: 'Seed', seedNum?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null } | null, participants?: Array<{ __typename?: 'Participant', id?: string | null, gamerTag?: string | null, prefix?: string | null, user?: { __typename?: 'User', id?: string | null, authorizations?: Array<{ __typename?: 'ProfileAuthorization', id?: string | null, externalId?: string | null, externalUsername?: string | null } | null> | null, location?: { __typename?: 'Address', country?: string | null, countryId?: number | null } | null } | null } | null> | null } | null } | null> | null } | null } | null };

export type ThumbnailEventMetaQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type ThumbnailEventMetaQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, name?: string | null, state?: ActivityState | null, startAt?: any | null, videogame?: { __typename?: 'Videogame', id?: string | null } | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, timezone?: string | null, images?: Array<{ __typename?: 'Image', id?: string | null, url?: string | null, type?: string | null } | null> | null } | null } | null };

export type ThumbnailEventSetsQueryVariables = Exact<{
  slug: Scalars['String']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type ThumbnailEventSetsQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, sets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', total?: number | null, totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Set', id?: string | null, state?: number | null, fullRoundText?: string | null, lPlacement?: number | null, stream?: { __typename?: 'Streams', streamName?: string | null } | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null } | null> | null } | null } | null> | null, games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null };

export type TournamentEventOverviewQueryVariables = Exact<{
  id: Scalars['ID']['input'];
  setCount: Scalars['Int']['input'];
  userId?: InputMaybe<Scalars['ID']['input']>;
  withUser: Scalars['Boolean']['input'];
}>;


export type TournamentEventOverviewQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, state?: ActivityState | null, phases?: Array<{ __typename?: 'Phase', id?: string | null, phaseOrder?: number | null, numSeeds?: number | null } | null> | null, standings?: { __typename?: 'StandingConnection', nodes?: Array<{ __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null, entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null, user?: { __typename?: 'User', images?: Array<{ __typename?: 'Image', url?: string | null } | null> | null } | null } | null> | null } | null } | null> | null } | null, sets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', id?: string | null, fullRoundText?: string | null, round?: number | null, lPlacement?: number | null, winnerId?: number | null, displayScore?: string | null, completedAt?: any | null, vodUrl?: string | null, stream?: { __typename?: 'Streams', streamName?: string | null } | null, phaseGroup?: { __typename?: 'PhaseGroup', id?: string | null, phase?: { __typename?: 'Phase', id?: string | null } | null } | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null } | null } | null> | null, games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null, userEntrant?: { __typename?: 'Entrant', id?: string | null, initialSeedNum?: number | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null } | null, paginatedSets?: { __typename?: 'SetConnection', nodes?: Array<{ __typename?: 'Set', winnerId?: number | null, displayScore?: string | null } | null> | null } | null } | null } | null };

export type TournamentEventStandingsQueryVariables = Exact<{
  id: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type TournamentEventStandingsQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, state?: ActivityState | null, standings?: { __typename?: 'StandingConnection', pageInfo?: { __typename?: 'PageInfo', total?: number | null, totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null, entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null, participants?: Array<{ __typename?: 'Participant', gamerTag?: string | null, prefix?: string | null } | null> | null } | null } | null> | null } | null } | null };

export type TournamentTopSeedsQueryVariables = Exact<{
  phaseId: Scalars['ID']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type TournamentTopSeedsQuery = { __typename?: 'Query', phase?: { __typename?: 'Phase', id?: string | null, seeds?: { __typename?: 'SeedConnection', nodes?: Array<{ __typename?: 'Seed', seedNum?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null } | null> | null } | null } | null };

export type TournamentSeedSetsQueryVariables = Exact<{
  id: Scalars['ID']['input'];
  entrantIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>> | InputMaybe<Scalars['ID']['input']>>;
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type TournamentSeedSetsQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, sets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Set', id?: string | null, fullRoundText?: string | null, round?: number | null, lPlacement?: number | null, winnerId?: number | null, displayScore?: string | null, completedAt?: any | null, phaseGroup?: { __typename?: 'PhaseGroup', id?: string | null, phase?: { __typename?: 'Phase', id?: string | null, name?: string | null } | null } | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null } | null } | null> | null } | null> | null } | null } | null };

export type TournamentEventPhasesQueryVariables = Exact<{
  id: Scalars['ID']['input'];
  maxPools: Scalars['Int']['input'];
}>;


export type TournamentEventPhasesQuery = { __typename?: 'Query', event?: { __typename?: 'Event', id?: string | null, phases?: Array<{ __typename?: 'Phase', id?: string | null, name?: string | null, numSeeds?: number | null, bracketType?: BracketType | null, phaseGroups?: { __typename?: 'PhaseGroupConnection', nodes?: Array<{ __typename?: 'PhaseGroup', id?: string | null, displayIdentifier?: string | null } | null> | null } | null } | null> | null } | null };

export type TournamentPoolSetsQueryVariables = Exact<{
  id: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  withStandings: Scalars['Boolean']['input'];
}>;


export type TournamentPoolSetsQuery = { __typename?: 'Query', phaseGroup?: { __typename?: 'PhaseGroup', id?: string | null, standings?: { __typename?: 'StandingConnection', nodes?: Array<{ __typename?: 'Standing', placement?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null } | null } | null> | null } | null, sets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Set', id?: string | null, fullRoundText?: string | null, round?: number | null, lPlacement?: number | null, winnerId?: number | null, state?: number | null, displayScore?: string | null, completedAt?: any | null, vodUrl?: string | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, initialSeedNum?: number | null } | null } | null> | null, winnerProgressionSeed?: { __typename?: 'Seed', groupSeedNum?: number | null, phaseGroup?: { __typename?: 'PhaseGroup', id?: string | null } | null } | null, loserProgressionSeed?: { __typename?: 'Seed', groupSeedNum?: number | null, phaseGroup?: { __typename?: 'PhaseGroup', id?: string | null } | null } | null } | null> | null } | null } | null };

export type TournamentPoolSeedsQueryVariables = Exact<{
  id: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
}>;


export type TournamentPoolSeedsQuery = { __typename?: 'Query', phaseGroup?: { __typename?: 'PhaseGroup', id?: string | null, seeds?: { __typename?: 'SeedConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Seed', entrant?: { __typename?: 'Entrant', id?: string | null } | null, progressionSource?: { __typename?: 'Progression', originPhaseGroup?: { __typename?: 'PhaseGroup', id?: string | null } | null } | null } | null> | null } | null } | null };

export type TournamentPageQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type TournamentPageQuery = { __typename?: 'Query', tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, slug?: string | null, startAt?: any | null, endAt?: any | null, timezone?: string | null, city?: string | null, addrState?: string | null, countryCode?: string | null, venueName?: string | null, venueAddress?: string | null, mapsPlaceId?: string | null, isOnline?: boolean | null, numAttendees?: number | null, state?: number | null, hashtag?: string | null, images?: Array<{ __typename?: 'Image', url?: string | null, type?: string | null } | null> | null, owner?: { __typename?: 'User', player?: { __typename?: 'Player', gamerTag?: string | null } | null } | null, links?: { __typename?: 'TournamentLinks', discord?: string | null } | null, streams?: Array<{ __typename?: 'Streams', streamName?: string | null, streamSource?: StreamSource | null, streamLogo?: string | null } | null> | null, events?: Array<{ __typename?: 'Event', id?: string | null, name?: string | null, slug?: string | null, startAt?: any | null, state?: ActivityState | null, type?: number | null, numEntrants?: number | null, videogame?: { __typename?: 'Videogame', id?: string | null, name?: string | null } | null } | null> | null } | null };

export type TournamentAddressQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type TournamentAddressQuery = { __typename?: 'Query', tournament?: { __typename?: 'Tournament', id?: string | null, events?: Array<{ __typename?: 'Event', id?: string | null, slug?: string | null } | null> | null } | null };

export type UserEventsQueryVariables = Exact<{
  slug: Scalars['String']['input'];
  userId: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  videogameIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>> | InputMaybe<Scalars['ID']['input']>>;
}>;


export type UserEventsQuery = { __typename?: 'Query', user?: { __typename?: 'User', id?: string | null, events?: { __typename?: 'EventConnection', pageInfo?: { __typename?: 'PageInfo', total?: number | null, totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Event', id?: string | null, name?: string | null, slug?: string | null, startAt?: any | null, numEntrants?: number | null, isOnline?: boolean | null, state?: ActivityState | null, videogame?: { __typename?: 'Videogame', id?: string | null, name?: string | null } | null, userEntrant?: { __typename?: 'Entrant', id?: string | null, initialSeedNum?: number | null, standing?: { __typename?: 'Standing', placement?: number | null, isFinal?: boolean | null } | null } | null, tournament?: { __typename?: 'Tournament', id?: string | null, name?: string | null, city?: string | null, addrState?: string | null, countryCode?: string | null, timezone?: string | null, images?: Array<{ __typename?: 'Image', url?: string | null } | null> | null } | null } | null> | null } | null } | null };

export type UserSetsQueryVariables = Exact<{
  playerId: Scalars['ID']['input'];
  page: Scalars['Int']['input'];
  perPage: Scalars['Int']['input'];
  eventIds?: InputMaybe<Array<InputMaybe<Scalars['ID']['input']>> | InputMaybe<Scalars['ID']['input']>>;
}>;


export type UserSetsQuery = { __typename?: 'Query', player?: { __typename?: 'Player', id?: string | null, sets?: { __typename?: 'SetConnection', pageInfo?: { __typename?: 'PageInfo', totalPages?: number | null } | null, nodes?: Array<{ __typename?: 'Set', id?: string | null, winnerId?: number | null, displayScore?: string | null, completedAt?: any | null, slots?: Array<{ __typename?: 'SetSlot', entrant?: { __typename?: 'Entrant', id?: string | null, name?: string | null, participants?: Array<{ __typename?: 'Participant', player?: { __typename?: 'Player', id?: string | null } | null } | null> | null } | null } | null> | null, games?: Array<{ __typename?: 'Game', selections?: Array<{ __typename?: 'GameSelection', selectionType?: GameSelectionType | null, selectionValue?: number | null, entrant?: { __typename?: 'Entrant', id?: string | null } | null } | null> | null } | null> | null } | null> | null } | null } | null };


export const PredictionEventMetaDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PredictionEventMeta"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"numEntrants"}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"url"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"tab"},"value":{"kind":"StringValue","value":"","block":false}},{"kind":"Argument","name":{"kind":"Name","value":"relative"},"value":{"kind":"BooleanValue","value":false}}]},{"kind":"Field","name":{"kind":"Name","value":"images"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"teamRosterSize"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"maxPlayers"}}]}},{"kind":"Field","name":{"kind":"Name","value":"phases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"phaseOrder"}},{"kind":"Field","name":{"kind":"Name","value":"numSeeds"}}]}}]}}]}}]} as unknown as DocumentNode<PredictionEventMetaQuery, PredictionEventMetaQueryVariables>;
export const PlayerFallbackCharacterDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PlayerFallbackCharacter"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"entrantId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"videogameId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"limit"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"entrantId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"recentStandings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"Variable","name":{"kind":"Name","value":"limit"}}},{"kind":"Argument","name":{"kind":"Name","value":"videogameId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"videogameId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"sortType"},"value":{"kind":"EnumValue","value":"RECENT"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<PlayerFallbackCharacterQuery, PlayerFallbackCharacterQueryVariables>;
export const PlayerTournamentResultsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PlayerTournamentResults"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"entrantId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"videogameId"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"entrantId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"event"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"state"}}]}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}},{"kind":"Field","name":{"kind":"Name","value":"setRecordWithoutByes"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"rankings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"5"}},{"kind":"Argument","name":{"kind":"Name","value":"videogameId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"videogameId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"rank"}},{"kind":"Field","name":{"kind":"Name","value":"title"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"images"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}},{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"sortType"},"value":{"kind":"EnumValue","value":"RECENT"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}},{"kind":"ObjectField","name":{"kind":"Name","value":"state"},"value":{"kind":"ListValue","values":[{"kind":"IntValue","value":"3"}]}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}},{"kind":"Field","name":{"kind":"Name","value":"total"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"round"}},{"kind":"Field","name":{"kind":"Name","value":"fullRoundText"}},{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"mainEntrantId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"entrantId"}}}]},{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"phase"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"phaseOrder"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"rankings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"limit"},"value":{"kind":"IntValue","value":"5"}},{"kind":"Argument","name":{"kind":"Name","value":"videogameId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"videogameId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"rank"}},{"kind":"Field","name":{"kind":"Name","value":"title"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}}]}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"character"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<PlayerTournamentResultsQuery, PlayerTournamentResultsQueryVariables>;
export const ResultsEventMetaDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ResultsEventMeta"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"numEntrants"}},{"kind":"Field","name":{"kind":"Name","value":"videogame"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"url"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"tab"},"value":{"kind":"StringValue","value":"","block":false}},{"kind":"Argument","name":{"kind":"Name","value":"relative"},"value":{"kind":"BooleanValue","value":false}}]},{"kind":"Field","name":{"kind":"Name","value":"images"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"teamRosterSize"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"maxPlayers"}}]}},{"kind":"Field","name":{"kind":"Name","value":"phases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"phaseOrder"}},{"kind":"Field","name":{"kind":"Name","value":"numSeeds"}}]}}]}}]}}]} as unknown as DocumentNode<ResultsEventMetaQuery, ResultsEventMetaQueryVariables>;
export const EventStandingsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventStandings"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"playerCount"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"videogame"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"addrState"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"url"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"tab"},"value":{"kind":"StringValue","value":"","block":false}},{"kind":"Argument","name":{"kind":"Name","value":"relative"},"value":{"kind":"BooleanValue","value":false}}]},{"kind":"Field","name":{"kind":"Name","value":"images"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"type"},"value":{"kind":"StringValue","value":"profile","block":false}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"teamRosterSize"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"maxPlayers"}},{"kind":"Field","name":{"kind":"Name","value":"minPlayers"}}]}},{"kind":"Field","name":{"kind":"Name","value":"entrants"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"phases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"numSeeds"}},{"kind":"Field","name":{"kind":"Name","value":"bracketType"}},{"kind":"Field","name":{"kind":"Name","value":"groupCount"}}]}},{"kind":"Field","name":{"kind":"Name","value":"standings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"playerCount"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"authorizations"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"types"},"value":{"kind":"ListValue","values":[{"kind":"EnumValue","value":"TWITTER"}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"externalUsername"}}]}},{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}},{"kind":"Field","name":{"kind":"Name","value":"countryId"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"authorizations"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"types"},"value":{"kind":"ListValue","values":[{"kind":"EnumValue","value":"TWITTER"}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"externalUsername"}}]}},{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}},{"kind":"Field","name":{"kind":"Name","value":"countryId"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventStandingsQuery, EventStandingsQueryVariables>;
export const EntrantsSetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EntrantsSets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"a"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"b"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"c"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"d"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"hasB"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"hasC"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"hasD"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","alias":{"kind":"Name","value":"a"},"name":{"kind":"Name","value":"entrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"a"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"50"}},{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}},{"kind":"Field","alias":{"kind":"Name","value":"b"},"name":{"kind":"Name","value":"entrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"b"}}}],"directives":[{"kind":"Directive","name":{"kind":"Name","value":"include"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"if"},"value":{"kind":"Variable","name":{"kind":"Name","value":"hasB"}}}]}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"50"}},{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}},{"kind":"Field","alias":{"kind":"Name","value":"c"},"name":{"kind":"Name","value":"entrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"c"}}}],"directives":[{"kind":"Directive","name":{"kind":"Name","value":"include"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"if"},"value":{"kind":"Variable","name":{"kind":"Name","value":"hasC"}}}]}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"50"}},{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}},{"kind":"Field","alias":{"kind":"Name","value":"d"},"name":{"kind":"Name","value":"entrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"d"}}}],"directives":[{"kind":"Directive","name":{"kind":"Name","value":"include"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"if"},"value":{"kind":"Variable","name":{"kind":"Name","value":"hasD"}}}]}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"50"}},{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<EntrantsSetsQuery, EntrantsSetsQueryVariables>;
export const RecapEventsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RecapEvents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"userId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"videogameIds"}},"type":{"kind":"ListType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"events"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"filter"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"videogameId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"videogameIds"}}}]}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"numEntrants"}},{"kind":"Field","name":{"kind":"Name","value":"isOnline"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"userEntrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"userId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"userId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"lat"}},{"kind":"Field","name":{"kind":"Name","value":"lng"}},{"kind":"Field","name":{"kind":"Name","value":"endAt"}},{"kind":"Field","name":{"kind":"Name","value":"images"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"type"},"value":{"kind":"StringValue","value":"profile","block":false}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<RecapEventsQuery, RecapEventsQueryVariables>;
export const RecapSetEventsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RecapSetEvents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"updatedAfter"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Timestamp"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"updatedAfter"},"value":{"kind":"Variable","name":{"kind":"Name","value":"updatedAfter"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"videogame"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<RecapSetEventsQuery, RecapSetEventsQueryVariables>;
export const RecapEventDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RecapEvent"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"userId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"numEntrants"}},{"kind":"Field","name":{"kind":"Name","value":"isOnline"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"userEntrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"userId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"userId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"lat"}},{"kind":"Field","name":{"kind":"Name","value":"lng"}},{"kind":"Field","name":{"kind":"Name","value":"endAt"}},{"kind":"Field","name":{"kind":"Name","value":"images"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"type"},"value":{"kind":"StringValue","value":"profile","block":false}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}}]}}]}}]}}]}}]} as unknown as DocumentNode<RecapEventQuery, RecapEventQueryVariables>;
export const RecapPlayerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RecapPlayer"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"images"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"type"},"value":{"kind":"StringValue","value":"profile","block":false}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}}]}},{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}}]}}]}}]}}]} as unknown as DocumentNode<RecapPlayerQuery, RecapPlayerQueryVariables>;
export const RecapSetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RecapSets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventIds"}},"type":{"kind":"ListType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"eventIds"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventIds"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"fullRoundText"}},{"kind":"Field","name":{"kind":"Name","value":"event"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}}]}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<RecapSetsQuery, RecapSetsQueryVariables>;
export const RecapSetPicksDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"RecapSetPicks"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventIds"}},"type":{"kind":"ListType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"eventIds"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventIds"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<RecapSetPicksQuery, RecapSetPicksQueryVariables>;
export const EventEntrantsPhaseSeedsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventEntrantsPhaseSeeds"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"phaseId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"phase"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"phaseId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"seeds"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"seedNum"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}}]}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventEntrantsPhaseSeedsQuery, EventEntrantsPhaseSeedsQueryVariables>;
export const EventEntrantsPageDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventEntrantsPage"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrants"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventEntrantsPageQuery, EventEntrantsPageQueryVariables>;
export const EventTopSeedsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"EventTopSeeds"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"phaseId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"phase"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"phaseId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"seeds"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"seedNum"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}}]}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"authorizations"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"types"},"value":{"kind":"ListValue","values":[{"kind":"EnumValue","value":"TWITTER"}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"externalId"}},{"kind":"Field","name":{"kind":"Name","value":"externalUsername"}}]}},{"kind":"Field","name":{"kind":"Name","value":"location"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"country"}},{"kind":"Field","name":{"kind":"Name","value":"countryId"}}]}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<EventTopSeedsQuery, EventTopSeedsQueryVariables>;
export const ThumbnailEventMetaDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ThumbnailEventMeta"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"videogame"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"images"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}}]}}]}}]} as unknown as DocumentNode<ThumbnailEventMetaQuery, ThumbnailEventMetaQueryVariables>;
export const ThumbnailEventSetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ThumbnailEventSets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"sortType"},"value":{"kind":"EnumValue","value":"RECENT"}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"fullRoundText"}},{"kind":"Field","name":{"kind":"Name","value":"lPlacement"}},{"kind":"Field","name":{"kind":"Name","value":"stream"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"streamName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<ThumbnailEventSetsQuery, ThumbnailEventSetsQueryVariables>;
export const TournamentEventOverviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentEventOverview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"setCount"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"userId"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"withUser"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"phases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"phaseOrder"}},{"kind":"Field","name":{"kind":"Name","value":"numSeeds"}}]}},{"kind":"Field","name":{"kind":"Name","value":"standings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"8"}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}},{"kind":"Field","name":{"kind":"Name","value":"user"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"images"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"type"},"value":{"kind":"StringValue","value":"profile","block":false}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}}]}}]}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"setCount"}}},{"kind":"Argument","name":{"kind":"Name","value":"sortType"},"value":{"kind":"EnumValue","value":"RECENT"}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"fullRoundText"}},{"kind":"Field","name":{"kind":"Name","value":"round"}},{"kind":"Field","name":{"kind":"Name","value":"lPlacement"}},{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"vodUrl"}},{"kind":"Field","name":{"kind":"Name","value":"stream"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"streamName"}}]}},{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"phase"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"userEntrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"userId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"userId"}}}],"directives":[{"kind":"Directive","name":{"kind":"Name","value":"include"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"if"},"value":{"kind":"Variable","name":{"kind":"Name","value":"withUser"}}}]}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}}]}},{"kind":"Field","name":{"kind":"Name","value":"paginatedSets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"40"}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentEventOverviewQuery, TournamentEventOverviewQueryVariables>;
export const TournamentEventStandingsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentEventStandings"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"standings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}},{"kind":"Field","name":{"kind":"Name","value":"prefix"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentEventStandingsQuery, TournamentEventStandingsQueryVariables>;
export const TournamentTopSeedsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentTopSeeds"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"phaseId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"phase"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"phaseId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"seeds"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"seedNum"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentTopSeedsQuery, TournamentTopSeedsQueryVariables>;
export const TournamentSeedSetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentSeedSets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"entrantIds"}},"type":{"kind":"ListType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"entrantIds"},"value":{"kind":"Variable","name":{"kind":"Name","value":"entrantIds"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"hideEmpty"},"value":{"kind":"BooleanValue","value":true}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"fullRoundText"}},{"kind":"Field","name":{"kind":"Name","value":"round"}},{"kind":"Field","name":{"kind":"Name","value":"lPlacement"}},{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"phase"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentSeedSetsQuery, TournamentSeedSetsQueryVariables>;
export const TournamentEventPhasesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentEventPhases"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"maxPools"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"event"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"phases"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"numSeeds"}},{"kind":"Field","name":{"kind":"Name","value":"bracketType"}},{"kind":"Field","name":{"kind":"Name","value":"phaseGroups"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"maxPools"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"displayIdentifier"}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentEventPhasesQuery, TournamentEventPhasesQueryVariables>;
export const TournamentPoolSetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentPoolSets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"withStandings"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Boolean"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"standings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"IntValue","value":"1"}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"IntValue","value":"64"}}]}}],"directives":[{"kind":"Directive","name":{"kind":"Name","value":"include"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"if"},"value":{"kind":"Variable","name":{"kind":"Name","value":"withStandings"}}}]}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"sortType"},"value":{"kind":"EnumValue","value":"ROUND"}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"fullRoundText"}},{"kind":"Field","name":{"kind":"Name","value":"round"}},{"kind":"Field","name":{"kind":"Name","value":"lPlacement"}},{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"vodUrl"}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"winnerProgressionSeed"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"groupSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"loserProgressionSeed"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"groupSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentPoolSetsQuery, TournamentPoolSetsQueryVariables>;
export const TournamentPoolSeedsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentPoolSeeds"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"phaseGroup"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"seeds"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"progressionSource"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"originPhaseGroup"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentPoolSeedsQuery, TournamentPoolSeedsQueryVariables>;
export const TournamentPageDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentPage"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"tournament"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"endAt"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"addrState"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"venueName"}},{"kind":"Field","name":{"kind":"Name","value":"venueAddress"}},{"kind":"Field","name":{"kind":"Name","value":"mapsPlaceId"}},{"kind":"Field","name":{"kind":"Name","value":"isOnline"}},{"kind":"Field","name":{"kind":"Name","value":"numAttendees"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"hashtag"}},{"kind":"Field","name":{"kind":"Name","value":"images"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}},{"kind":"Field","name":{"kind":"Name","value":"owner"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"gamerTag"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"links"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"discord"}}]}},{"kind":"Field","name":{"kind":"Name","value":"streams"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"streamName"}},{"kind":"Field","name":{"kind":"Name","value":"streamSource"}},{"kind":"Field","name":{"kind":"Name","value":"streamLogo"}}]}},{"kind":"Field","name":{"kind":"Name","value":"events"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"numEntrants"}},{"kind":"Field","name":{"kind":"Name","value":"videogame"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}}]}}]}}]}}]} as unknown as DocumentNode<TournamentPageQuery, TournamentPageQueryVariables>;
export const TournamentAddressDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"TournamentAddress"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"tournament"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"events"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}}]}}]}}]}}]} as unknown as DocumentNode<TournamentAddressQuery, TournamentAddressQueryVariables>;
export const UserEventsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"UserEvents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"slug"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"userId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"videogameIds"}},"type":{"kind":"ListType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"user"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"slug"},"value":{"kind":"Variable","name":{"kind":"Name","value":"slug"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"events"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"query"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"ObjectField","name":{"kind":"Name","value":"filter"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"videogameId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"videogameIds"}}}]}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"total"}},{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"slug"}},{"kind":"Field","name":{"kind":"Name","value":"startAt"}},{"kind":"Field","name":{"kind":"Name","value":"numEntrants"}},{"kind":"Field","name":{"kind":"Name","value":"isOnline"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"videogame"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}},{"kind":"Field","name":{"kind":"Name","value":"userEntrant"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"userId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"userId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"initialSeedNum"}},{"kind":"Field","name":{"kind":"Name","value":"standing"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"placement"}},{"kind":"Field","name":{"kind":"Name","value":"isFinal"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"tournament"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"city"}},{"kind":"Field","name":{"kind":"Name","value":"addrState"}},{"kind":"Field","name":{"kind":"Name","value":"countryCode"}},{"kind":"Field","name":{"kind":"Name","value":"timezone"}},{"kind":"Field","name":{"kind":"Name","value":"images"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"type"},"value":{"kind":"StringValue","value":"profile","block":false}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"url"}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<UserEventsQuery, UserEventsQueryVariables>;
export const UserSetsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"UserSets"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"page"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"eventIds"}},"type":{"kind":"ListType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"playerId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"sets"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"page"},"value":{"kind":"Variable","name":{"kind":"Name","value":"page"}}},{"kind":"Argument","name":{"kind":"Name","value":"perPage"},"value":{"kind":"Variable","name":{"kind":"Name","value":"perPage"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"eventIds"},"value":{"kind":"Variable","name":{"kind":"Name","value":"eventIds"}}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalPages"}}]}},{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"winnerId"}},{"kind":"Field","name":{"kind":"Name","value":"displayScore"}},{"kind":"Field","name":{"kind":"Name","value":"completedAt"}},{"kind":"Field","name":{"kind":"Name","value":"slots"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"participants"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"player"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"games"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selections"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"selectionType"}},{"kind":"Field","name":{"kind":"Name","value":"selectionValue"}},{"kind":"Field","name":{"kind":"Name","value":"entrant"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}}]}}]}}]}}]}}]}}]}}]} as unknown as DocumentNode<UserSetsQuery, UserSetsQueryVariables>;