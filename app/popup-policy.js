'use strict';
function popupAllowed(url,opener,allowed){return allowed(opener)&&(url===''||url==='about:blank'||allowed(url));}
function popupNavigation(url,isMain,allowed,allowedFrame){return url==='about:blank'||(isMain?allowed(url):allowedFrame(url));}
module.exports={popupAllowed,popupNavigation};
