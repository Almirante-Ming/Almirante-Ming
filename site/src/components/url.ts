const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Internal URL under the site base, e.g. url('projects/rose/') → '/Almirante-Ming/projects/rose/'. */
export const url = (path = '') => `${base}${path.replace(/^\//, '')}`;
