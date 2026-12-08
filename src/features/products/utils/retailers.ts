const KROGER_FAMILY = new Set([
  'bakers',
  'citymarket',
  'dillons',
  'frys',
  'fredmeyer',
  'harristeeter',
  'kingsoopers',
  'jaycfoodstores',
  'kroger',
  'marianos',
  'metromarket',
  'payslessupermarkets',
  'payless',
  'picknsave',
  'qfc',
  'ralphs',
  'smiths',
  'gerbes',
  'owens',
  'rulerfoods',
]);

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function isKrogerFamilyRetailer(name: string): boolean {
  return KROGER_FAMILY.has(normalizeName(name));
}
