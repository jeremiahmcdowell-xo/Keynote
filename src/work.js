export const websites = [
  {
    name: 'AfterCard',
    category: 'Art & design',
    activityDate: '2026-11-29T11:06:51Z',
    style: 'creative',
    url: 'https://aftercard.kpnsolute.com/',
    description: 'Learn typography, create designs, and discover other creators.',
  },
  {
    name: 'ePaperclip',
    activityDate: '2026-11-30T16:38:00Z',
    style: 'infra',
    category: 'Infrastructure · In development',
    url: 'https://papercliped.co/epaperclip',
    description: 'A self-hosted control center I’m building for Proxmox and AI workers.',
  },
]

export const papercliped = {
  id: 'papercliped',
  name: 'Papercliped',
  activityDate: '2026-11-29T07:15:44Z',
  style: 'open',
  full_name: 'OpenSourcx/papercliped',
  html_url: 'https://github.com/OpenSourcx/papercliped',
  description: 'An open-source connector for managing Paperclip agents and work from MCP apps.',
  language: 'TypeScript',
}

// Curated highlights, dated by verified project activity rather than a launch claim.
export const activeWork = [
  { ...papercliped, url: papercliped.html_url, category: 'Open source' },
  ...websites,
].sort((a, b) => b.activityDate.localeCompare(a.activityDate))
