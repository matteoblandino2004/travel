// Offline picks used in demo mode, or when the AI function can't be reached.
import type { Recommendation } from './types';

type Row = [name: string, kind: Recommendation['kind'], category: string, price: number | null, area: string, why: string];

const DATA: Record<string, Row[]> = {
  JP: [
    ['Tsukiji Outer Market breakfast', 'food', 'seafood', 1, 'Tsukiji, Tokyo', 'Tamagoyaki, fresh uni and grilled scallops from the stalls'],
    ['Nakameguro canal walk', 'place', 'culture', null, 'Nakameguro, Tokyo', 'Boutiques and cafés along a cherry-tree-lined canal'],
    ['Kaiseki dinner in Gion', 'food', 'fine_dining', 4, 'Gion, Kyoto', 'A seasonal multi-course meal in a traditional machiya'],
    ['Hike the Kumano Kodo', 'activity', 'nature', null, 'Kii Peninsula', 'Ancient pilgrimage trails through cedar forest'],
    ['Onsen night in Hakone', 'activity', 'wellness', null, 'Hakone', 'Hot springs with views of Mt. Fuji'],
    ['Omoide Yokocho yakitori', 'food', 'street_food', 1, 'Shinjuku, Tokyo', 'Tiny smoky skewer bars in “Memory Lane”'],
  ],
  IT: [
    ['Cacio e pepe at Felice a Testaccio', 'food', 'italian', 2, 'Testaccio, Rome', 'The classic Roman pasta, tossed tableside'],
    ['Borghese Gallery', 'activity', 'art', null, 'Villa Borghese, Rome', 'Bernini sculptures in a small, timed-entry museum'],
    ['Hike the Sentiero degli Dei', 'activity', 'nature', null, 'Amalfi Coast', 'The “Path of the Gods” above the sea'],
    ['Gelato at Gelateria dei Neri', 'food', 'dessert', 1, 'Florence', 'Locals’ favorite; try the fig and walnut'],
    ['Aperitivo on the Navigli', 'food', 'bar', 2, 'Milan', 'Spritz with free snacks by the canals'],
    ['Pompeii with an archaeologist guide', 'activity', 'history', null, 'Naples', 'A Roman city frozen in time'],
  ],
  FR: [
    ['Musée d’Orsay', 'activity', 'art', null, 'Paris', 'Impressionists in a Beaux-Arts train station'],
    ['Du Pain et des Idées', 'food', 'cafe', 1, 'Canal Saint-Martin, Paris', 'Pistachio escargot pastries worth the queue'],
    ['Le Comptoir du Relais', 'food', 'local', 3, 'Saint-Germain, Paris', 'Classic bistro cooking'],
    ['Day trip to Mont-Saint-Michel', 'place', 'landmark', null, 'Normandy', 'A tidal island abbey'],
    ['Wine tasting in Beaune', 'activity', 'food_tour', null, 'Burgundy', 'Cellar visits in the heart of Burgundy'],
    ['Calanques boat and swim', 'activity', 'beach', null, 'Marseille', 'Turquoise coves between limestone cliffs'],
  ],
  ES: [
    ['Pintxos crawl in Parte Vieja', 'food', 'bar', 2, 'San Sebastián', 'Hop bar to bar for small bites'],
    ['Alhambra at opening time', 'activity', 'history', null, 'Granada', 'Moorish palaces before the crowds'],
    ['Mercado de San Miguel', 'food', 'street_food', 2, 'Madrid', 'Tapas stalls in a glass market hall'],
    ['Flamenco in Triana', 'activity', 'culture', null, 'Seville', 'Live flamenco where it was born'],
    ['Park Güell at sunset', 'place', 'landmark', null, 'Barcelona', 'Gaudí mosaics over the city'],
    ['Paella at La Pepica', 'food', 'seafood', 3, 'Valencia', 'Beachfront paella since 1898'],
  ],
  PT: [
    ['Time Out Market', 'food', 'street_food', 2, 'Cais do Sodré, Lisbon', 'Chefs’ stalls under one roof'],
    ['Fado night in Alfama', 'activity', 'culture', null, 'Alfama, Lisbon', 'Soulful Portuguese music in tiny taverns'],
    ['Port tasting in Gaia', 'activity', 'food_tour', null, 'Porto', 'Cellars across the river from Porto'],
    ['Benagil sea cave by kayak', 'activity', 'adventure', null, 'Algarve', 'Paddle into the famous cave'],
    ['Cervejaria Ramiro', 'food', 'seafood', 3, 'Lisbon', 'Garlic prawns and a steak sandwich for dessert'],
    ['Pena Palace', 'place', 'landmark', null, 'Sintra', 'A technicolor palace in the hills'],
  ],
  IS: [
    ['Northern lights tour', 'activity', 'nature', null, 'Outside Reykjavík', 'Best chances September to March'],
    ['Sky Lagoon', 'activity', 'wellness', null, 'Kópavogur', 'Oceanside infinity pool and sauna ritual'],
    ['Glacier hike on Sólheimajökull', 'activity', 'adventure', null, 'South Coast', 'Crampons on a real glacier'],
    ['Bæjarins Beztu hot dog', 'food', 'street_food', 1, 'Reykjavík', 'The famous lamb hot dog'],
    ['Dill', 'food', 'fine_dining', 4, 'Reykjavík', 'New Nordic tasting menu'],
    ['Golden Circle drive', 'place', 'landmark', null, 'Southwest Iceland', 'Þingvellir, Geysir and Gullfoss'],
  ],
  PE: [
    ['Machu Picchu at sunrise', 'place', 'history', null, 'Urubamba', 'Take the first bus up'],
    ['Rainbow Mountain hike', 'activity', 'adventure', null, 'Cusco region', 'High-altitude trek to striped peaks'],
    ['Ceviche at La Mar', 'food', 'seafood', 3, 'Miraflores, Lima', 'Lima’s classic cevichería'],
    ['San Pedro Market', 'food', 'local', 1, 'Cusco', 'Fresh juices and local lunches'],
    ['Sacred Valley by bike', 'activity', 'nature', null, 'Sacred Valley', 'Ride between Inca terraces'],
    ['Central', 'food', 'fine_dining', 4, 'Barranco, Lima', 'A tasting menu that climbs the Andes'],
  ],
  US: [
    ['The Met', 'activity', 'art', null, 'Manhattan, NY', 'One of the world’s great museums'],
    ['Katz’s Delicatessen', 'food', 'local', 2, 'Lower East Side, NY', 'Pastrami on rye'],
    ['Walk the Brooklyn Bridge', 'place', 'landmark', null, 'New York', 'Go early for skyline views'],
    ['Comedy Cellar', 'activity', 'nightlife', null, 'Greenwich Village, NY', 'Surprise drop-ins from big comedians'],
    ['Franklin Barbecue', 'food', 'bbq', 2, 'Austin, TX', 'Brisket worth the line'],
    ['Zion’s Angels Landing', 'activity', 'adventure', null, 'Utah', 'A chain-assisted ridge hike'],
  ],
  MX: [
    ['Tacos at El Califa de León', 'food', 'mexican', 1, 'San Rafael, CDMX', 'Michelin-starred taco stand'],
    ['Museo Nacional de Antropología', 'activity', 'history', null, 'Chapultepec, CDMX', 'The Aztec Sun Stone'],
    ['Lucha libre at Arena México', 'activity', 'sports', null, 'CDMX', 'Masked wrestling and chaos'],
    ['Swim in Cenote Suytun', 'activity', 'nature', null, 'Valladolid', 'A cave pool with a light beam'],
    ['Mezcal tasting', 'activity', 'food_tour', null, 'Oaxaca', 'Visit a palenque in the hills'],
    ['Pujol', 'food', 'fine_dining', 4, 'Polanco, CDMX', 'Famous mole madre'],
  ],
};

const GENERIC: Row[] = [
  ['A walking tour with a local guide', 'activity', 'culture', null, 'Old town', 'The fastest way to get your bearings'],
  ['The main food market', 'food', 'local', 1, 'City center', 'Eat what locals eat, cheaply'],
  ['Sunset from the best viewpoint', 'place', 'landmark', null, 'Ask your host', 'Every city has one'],
  ['The national museum', 'activity', 'history', null, 'City center', 'Context for everything else you’ll see'],
  ['A cooking class', 'activity', 'food_tour', null, 'Varies', 'Learn a dish to take home'],
  ['A day trip into nature', 'activity', 'nature', null, 'Nearby', 'Get out of the city for a day'],
];

export function fallbackRecommendations(countryCode: string): Recommendation[] {
  return (DATA[countryCode] ?? GENERIC).map(([name, kind, category, price_level, area, why]) => ({
    name,
    kind,
    category,
    price_level,
    area,
    why,
  }));
}
