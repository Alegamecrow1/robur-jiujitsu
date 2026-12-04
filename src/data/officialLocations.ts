// Official directory: https://roburjiujitsu.wordpress.com/about/ (Locais).
// Directory entries are separate from the registered academy units and training schedules.
export const OFFICIAL_ROBUR_LOCATIONS = [
  {
    id: 'salvador-vila-laura',
    country: 'Brasil', flag: '🇧🇷', city: 'Salvador · Bahia',
    name: 'Sede Vila Laura', venue: 'Robur Jiu Jitsu',
    professor: 'Diego Lopez Martinez',
    address: 'Rua Bernardo Spector, nº 9E',
    reference: 'Próximo ao Colégio Estadual Frederico Costa',
    phone: '+55 71 99207-6918', phoneDigits: '5571992076918',
    mapQuery: 'Rua Bernardo Spector, 9E, Vila Laura, Salvador, Bahia, Brasil',
    registeredUnit: 'Sede Vila Laura - Salvador',
  },
  {
    id: 'irara-bahia',
    country: 'Brasil', flag: '🇧🇷', city: 'Irará · Bahia',
    name: 'Unidade Irará', venue: 'Centro de Treinamento Robson Thai',
    professor: 'Layon Levy',
    address: 'Rua Agenor Alves da Lima, 247-19',
    reference: 'Próximo ao posto Ipiranga',
    phone: '+55 75 98157-0708', phoneDigits: '5575981570708',
    mapQuery: 'Rua Agenor Alves da Lima, 247-19, Irará, Bahia, Brasil',
    registeredUnit: null,
  },
  {
    id: 'vila-nova-de-gaia',
    country: 'Portugal', flag: '🇵🇹', city: 'Vila Nova de Gaia · Porto',
    name: 'Robur Portugal', venue: 'Gaia Sport Center',
    professor: 'Marcos Nunes',
    address: 'Rua General Torres, nº 1162',
    reference: 'Próximo ao Centro Hospitalar Vila Nova de Gaia',
    phone: '+351 919 003 446', phoneDigits: '351919003446',
    mapQuery: 'Gaia Sport Center, Rua General Torres 1162, Vila Nova de Gaia, Portugal',
    registeredUnit: 'Robur Portugal',
  },
] as const;
export const OFFICIAL_ROBUR_LOCATIONS_SOURCE = 'https://roburjiujitsu.wordpress.com/about/';
