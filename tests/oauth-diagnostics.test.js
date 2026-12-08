'use strict';
const assert=require('node:assert/strict'),{createDiagnostics,oauthProject,oauthGoogle,oauthConsole,oauthCoop}=require('../app/compatibility');
const source='https://chanelproyecciones.space/';
assert(oauthProject(source));assert(oauthProject('https://www.chanelproyecciones.space/'));assert(!oauthProject('https://chanelproyecciones.space.evil.com/'));assert(!oauthProject('https://chanelproyecciones.space:444/'));
assert(oauthGoogle('https://accounts.google.com/o/oauth2/v2/auth'));assert(!oauthGoogle('https://accounts.google.com.evil.com/'));
assert.equal(oauthCoop({'Cross-Origin-Opener-Policy':['same-origin-allow-popups']}),'OAUTH_COOP_ALLOW_POPUPS');
assert.equal(oauthCoop({'cross-origin-opener-policy':['same-origin']}),'OAUTH_COOP_SAME_ORIGIN');assert.equal(oauthCoop({}),'OAUTH_COOP_ABSENT');assert.equal(oauthCoop({'cross-origin-opener-policy':['same-origin','unsafe-none']}),'OAUTH_COOP_OTHER');
assert.equal(oauthConsole('Cross-Origin-Opener-Policy policy would block the window.closed call.'),'OAUTH_COOP_WARNING');assert.equal(oauthConsole('disallowed_useragent'),'OAUTH_DISALLOWED_USERAGENT');assert.equal(oauthConsole('random private string'),null);
const d=createDiagnostics();d.record('oauth',source,'https://accounts.google.com/?code=secret','OAUTH_POPUP_OPENED');d.record('oauth',source,'https://accounts.google.com/#secret','OAUTH_POPUP_CLOSED');assert.equal(d.snapshot().length,2);assert(!JSON.stringify(d.snapshot()).includes('secret'));assert.equal(d.snapshot()[0].reason,'OAUTH_POPUP_CLOSED');d.record('oauth',source,source,'raw-secret');assert.equal(d.snapshot()[0].reason,'ERROR');console.log('OAuth diagnostics: fixed categories, scoped hosts, header classification, no sensitive URLs');
