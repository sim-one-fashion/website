import { socialProfiles } from '@/lib/public-settings';

export default function SocialLinks({ values }: { values?: unknown }) {
  const profiles = socialProfiles(values);
  if (!profiles.length) return null;
  return (
    <ul className="sim-social-links" aria-label="SIM One Fashion social profiles">
      {profiles.map(({ name, icon, href }) => (
        <li key={icon}>
          <a href={href} aria-label={name} title={name}>
            <img src={'/brand/social/' + icon + '.svg'} width={20} height={20} alt="" />
          </a>
        </li>
      ))}
    </ul>
  );
}
