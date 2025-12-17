export interface GameDefinition {
  id: string
  label: string
  url: string
}

export const games: GameDefinition[] = [
  {
    id: 'zork1',
    label: 'Zork I',
    url: '/games/zork1.z3',
  },
  {
    id: 'zork2',
    label: 'Zork II',
    url: '/games/zork2.z3',
  },
  {
    id: 'zork3',
    label: 'Zork III',
    url: '/games/zork3.z3',
  },
]

export const defaultGameId = 'zork1'

export const getGameById = (id: string): GameDefinition | undefined =>
  games.find((g) => g.id === id)


