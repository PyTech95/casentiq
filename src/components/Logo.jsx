/* The client's Casentiq logo: the phone mark and the CASENTIQ wordmark, as supplied (public/*.png).
   To change the logo later, replace those picture files. */
export const HeaderLogo = () => (
  <span className="logo"><img className="logo-mark" src="/mark.png" alt="" width="500" height="422" /><img className="logo-word" src="/wordmark.png" alt="Casentiq" width="1245" height="205" /></span>
);

export const FooterLogo = () => <img className="foot-logo" src="/logo-white.png" alt="Casentiq, premium phone cases" width="1245" height="687" loading="lazy" />;
