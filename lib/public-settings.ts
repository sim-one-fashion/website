import profiles from './social-profiles.json';

export function socialProfiles(values: unknown) {
  const links = values && typeof values === 'object' ? values as Record<string, unknown> : {};
  return profiles.flatMap(profile => {
    if (!Object.hasOwn(links, profile.icon)) return [profile];
    const href = links[profile.icon];
    return typeof href === 'string' && /^https:\/\//i.test(href) && URL.canParse(href)
      ? [{ ...profile, href }] : [];
  });
}

export function whatsappNumber(value: unknown) {
  const number = String(value ?? '').replace(/\D/g, '');
  return /^[1-9]\d{7,14}$/.test(number) ? number : '';
}
