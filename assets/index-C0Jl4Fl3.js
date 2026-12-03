(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=1e4,t=`Text is too short to contain a checkable claim (minimum 20 characters).`,n=`Text exceeds the ${e.toLocaleString()}-character limit. Please shorten the post before submitting.`,r=[{label:`API key (hex/base64 token)`,re:/\b[A-Za-z0-9_\-]{32,}\b/},{label:`Password or key assignment`,re:/(?:password|passwd|api[_-]?key|secret|token|auth)\s*[=:]\s*\S+/i},{label:`PEM private key block`,re:/-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/},{label:`AWS access key ID`,re:/(?:AKIA|ASIA|AROA|AIDA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/},{label:`Bearer token fragment`,re:/\bBearer\s+[A-Za-z0-9\-._~+/]+=*/i}];function i(e){let t=[];for(let{label:n,re:i}of r){let r=new RegExp(i.source,i.flags.includes(`g`)?i.flags:i.flags+`g`),a;for(;(a=r.exec(e))!==null;)t.push({label:n,match:a[0],offset:a.index})}return t}function a(e){let r=e.trim();return r.length<20?{ok:!1,error:`too_short`,message:t}:r.length>1e4?{ok:!1,error:`too_long`,message:n}:{ok:!0,original:e,trimmed:r,credentialMatches:i(r)}}function o(t,n){let r=document.createElement(`form`);r.setAttribute(`aria-label`,`Claim intake form`),r.className=`intake-form`;let i=document.createElement(`textarea`);i.id=`claim-text`,i.name=`claim-text`,i.rows=8,i.placeholder=`Paste a claim post here (20 – 10,000 characters)…`,i.setAttribute(`aria-label`,`Claim post text`),i.setAttribute(`aria-required`,`true`),i.setAttribute(`aria-describedby`,`char-counter field-error credential-warning`),i.maxLength=e;let o=document.createElement(`span`);o.id=`char-counter`,o.setAttribute(`aria-live`,`polite`),o.setAttribute(`aria-atomic`,`true`),o.className=`char-counter`,g();let s=document.createElement(`p`);s.id=`field-error`,s.setAttribute(`role`,`alert`),s.setAttribute(`aria-live`,`assertive`),s.className=`field-error`,s.hidden=!0;let c=document.createElement(`div`);c.id=`credential-warning`,c.setAttribute(`role`,`alert`),c.setAttribute(`aria-live`,`assertive`),c.className=`credential-warning`,c.hidden=!0;let l=document.createElement(`button`);l.type=`submit`,l.textContent=`Analyse claim`,l.className=`intake-submit`,r.append(i,o,s,c,l),t.appendChild(r),i.addEventListener(`input`,()=>{g(),m(),h()}),r.addEventListener(`submit`,e=>{e.preventDefault(),u()});function u(){let e=a(i.value);e.ok?e.credentialMatches.length>0?f(e,()=>{d(e)}):d(e):p(e.message)}function d(e){i.readOnly=!0,l.disabled=!0,m(),h(),n.onSubmit(e)}function f(e,t){c.hidden=!1,c.innerHTML=``;let n=document.createElement(`strong`);n.textContent=`⚠ Possible credential detected in your text. Review before proceeding.`,c.appendChild(n);let r=document.createElement(`ul`);for(let t of e.credentialMatches){let e=document.createElement(`li`);e.textContent=`${t.label}: "${t.match.slice(0,40)}${t.match.length>40?`…`:``}"`,r.appendChild(e)}c.appendChild(r);let i=document.createElement(`div`),a=document.createElement(`button`);a.type=`button`,a.textContent=`Strip credentials and proceed`,a.addEventListener(`click`,()=>{let n=e.trimmed,r=[...e.credentialMatches].sort((e,t)=>t.offset-e.offset);for(let e of r)n=n.slice(0,e.offset)+`[REDACTED]`+n.slice(e.offset+e.match.length);h(),t()});let o=document.createElement(`button`);o.type=`button`,o.textContent=`Proceed anyway`,o.addEventListener(`click`,()=>{h(),t()}),i.append(a,o),c.appendChild(i)}function p(e){s.textContent=e,s.hidden=!1}function m(){s.textContent=``,s.hidden=!0}function h(){c.innerHTML=``,c.hidden=!0}function g(){let t=i.value.trim().length;o.textContent=`${t.toLocaleString()} / ${e.toLocaleString()} characters`,o.classList.toggle(`counter--warn`,t>e*.9),o.classList.toggle(`counter--error`,t>e),o.classList.toggle(`counter--short`,t>0&&t<20)}return()=>{t.removeChild(r)}}var s=`modulepreload`,c=function(e,t){return new URL(e,t).href},l={},u=function(e){return e.pathname.endsWith(`.css`)},d=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw e[t]=void 0,n});return e[t]=i,i},f=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);function o(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function f(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}r=o(t.map(t=>{t=c(t,n);let r=f(t),i=u(r);return d(l,r.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}if((i?e.styles:e.all).has(r.href))return;let t=document.createElement(`link`);if(t.rel=i?`stylesheet`:s,i||(t.as=`script`),t.crossOrigin=``,t.href=r.href,a&&t.setAttribute(`nonce`,a),document.head.appendChild(t),i)return new Promise((e,n)=>{let i=a=>{t.removeEventListener(`load`,i),t.removeEventListener(`error`,i),a.type===`error`?n(Error(`Unable to preload CSS for ${r}`)):e(a)};t.addEventListener(`load`,i),t.addEventListener(`error`,i)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},p=class{async complete(e){if(e.text.includes(`turned $50 into $4,890`))return{rawJson:m,source:`fixture`};let t={subClaims:[{id:`sc-01`,span:[0,e.text.length],text:e.text.slice(0,200),domain:`unrouted`,statedValue:null,unit:null,entities:{},dateExpr:null,arithmeticOperands:null,unroutedReason:`Fixture mode: no recorded decomposition for this text. Supply a real provider for live decomposition.`,userEdited:!1,originalExtraction:null}]};return{rawJson:JSON.stringify(t),source:`fixture`}}},m=JSON.stringify({subClaims:[{id:`sc-01`,span:[0,62],text:`$50 into $4,890 is a 9,680% gain`,domain:`arithmetic`,statedValue:9680,unit:`%`,entities:{},dateExpr:null,arithmeticOperands:{kind:`percentage_change`,values:[50,4890],statedResult:9680},unroutedReason:null,userEdited:!1,originalExtraction:null},{id:`sc-02`,span:[0,82],text:`48 hours trading BTC last weekend`,domain:`date`,statedValue:48,unit:`hours`,entities:{asset:`BTC`},dateExpr:`last weekend`,arithmeticOperands:null,unroutedReason:null,userEdited:!1,originalExtraction:null},{id:`sc-03`,span:[83,131],text:`BTC was only $61,200 on Saturday Oct 10`,domain:`price`,statedValue:61200,unit:`USD`,entities:{symbol:`BTC`},dateExpr:`Saturday Oct 10`,arithmeticOperands:null,unroutedReason:null,userEdited:!1,originalExtraction:null},{id:`sc-04`,span:[132,186],text:`in yen I was up about ¥9.4 million`,domain:`fx`,statedValue:94e5,unit:`JPY`,entities:{fromCurrency:`USD`,toCurrency:`JPY`},dateExpr:`Saturday Oct 10`,arithmeticOperands:null,unroutedReason:null,userEdited:!1,originalExtraction:null},{id:`sc-05`,span:[187,236],text:`The bot's repo hit 2,000 stars in its first 3 days`,domain:`repo`,statedValue:2e3,unit:`stars`,entities:{durationDays:3},dateExpr:null,arithmeticOperands:null,unroutedReason:null,userEdited:!1,originalExtraction:null},{id:`sc-06`,span:[242,296],text:`it never even rained in Tokyo that weekend`,domain:`weather`,statedValue:0,unit:`mm`,entities:{city:`Tokyo`},dateExpr:`that weekend`,arithmeticOperands:null,unroutedReason:null,userEdited:!1,originalExtraction:null}]}),h=3e4,g=1,_=2,v=class{#e;constructor(e){this.#e=e??new p}async decompose(e){let{validateDecomposition:t}=await f(async()=>{let{validateDecomposition:e}=await import(`./schemaValidator-BLCEVd5N.js`);return{validateDecomposition:e}},[],import.meta.url),n,r=0;for(let i=0;i<=_;i++){let i;for(;;)try{i=await b(this.#e.complete({text:e,priorErrors:n}),h);break}catch(e){if(r++,r>g)return{ok:!1,reason:`network`,message:e instanceof y?`Decomposition timed out. Please try again.`:`Decomposition request failed: ${String(e)}`}}let a=t(i.rawJson);if(a.ok)return{ok:!0,subClaims:a.subClaims,source:i.source};n=a.errors}return{ok:!1,reason:`schema`,message:`Decomposition output did not match the expected schema after retries. You can enter sub-claims manually.`}}},y=class extends Error{constructor(){super(`Request timed out`),this.name=`TimeoutError`}};function b(e,t){return new Promise((n,r)=>{let i=setTimeout(()=>r(new y),t);e.then(e=>{clearTimeout(i),n(e)},e=>{clearTimeout(i),r(e)})})}function x(e){let t=/[+-]?(?:[$€£¥₿]|\bUSD\b|\bEUR\b|\bGBP\b|\bJPY\b)?[\s]?(\d[\d,]*(?:\.\d+)?)([kKmMbBxX×])?(?=%|\b)/g,n=[],r;for(;(r=t.exec(e))!==null;){let e=parseFloat(r[1].replace(/,/g,``));if(Number.isNaN(e))continue;let t=r[2]?.toLowerCase();t===`k`?e*=1e3:t===`m`?e*=1e6:t===`b`&&(e*=1e9),n.push(e)}return n}var S=.02;function C(e,t){return e===0&&t===0||Math.abs(e-t)/(Math.abs(t)||1)<=S}function w(e,t){if(t.length<3)return null;let n=/(\d[\d,]*(?:\.\d+)?)\s*%/g,r,i=[];for(;(r=n.exec(e))!==null;){let e=parseFloat(r[1].replace(/,/g,``));Number.isNaN(e)||i.push(e)}if(i.length===0)return null;for(let e of i)for(let n=0;n<t.length;n++)for(let r=0;r<t.length;r++){if(n===r)continue;let i=t[n],a=t[r];if(i!==0&&C((a-i)/Math.abs(i)*100,e))return{kind:`percentage_change`,values:[i,a],statedResult:e}}return null}function T(e,t){if(t.length<3)return null;let n=/(\d[\d,]*(?:\.\d+)?)\s*[x×times]/gi,r,i=[];for(;(r=n.exec(e))!==null;){let e=parseFloat(r[1].replace(/,/g,``));Number.isNaN(e)||i.push(e)}if(i.length===0)return null;for(let e of i)for(let n=0;n<t.length;n++)for(let r=0;r<t.length;r++){if(n===r)continue;let i=t[n],a=t[r];if(i!==0&&C(a/i,e))return{kind:`multiple`,values:[i,a],statedResult:e}}return null}function E(e){if(e.length<3)return null;for(let t=0;t<e.length;t++)for(let n=t+1;n<e.length;n++){let r=e[t]+e[n];for(let i=0;i<e.length;i++)if(i!==t&&i!==n&&C(r,e[i]))return{kind:`sum`,values:[e[t],e[n]],statedResult:e[i]}}return null}function D(e){if(e.length<3)return null;for(let t=0;t<e.length;t++)for(let n=0;n<e.length;n++){if(t===n)continue;let r=e[t]-e[n];for(let i=0;i<e.length;i++)if(i!==t&&i!==n&&C(r,e[i])&&r>=0)return{kind:`difference`,values:[e[t],e[n]],statedResult:e[i]}}return null}var ee=/\b(?:gain|profit|loss|percent|%|times|x|×|total|sum|plus|minus|equals?|turned|grew|grew by|up by|down by|increase|decrease|return)\b/i;function te(e,t){return e.map(e=>ne(e,t))}function ne(e,t){if(e.domain===`arithmetic`||!ee.test(e.text))return e;let n=x(e.text);if(n.length<3||!n.every(e=>O(e,t)))return e;let r=w(e.text,n)??T(e.text,n)??E(n)??D(n);return r===null?{...e,entities:{...e.entities,arithmeticAmbiguity:`Arithmetic relationship suspected but operands could not be identified with confidence.`}}:{...e,domain:`arithmetic`,arithmeticOperands:r,entities:{...e.entities}}}function O(e,t){let n=Math.round(e);if(C(e,n)){let e=n.toString(),r=n.toLocaleString(`en-US`);if(t.includes(e)||t.includes(r))return!0}let r=e.toString();return t.includes(r)}var re=[`price`,`fx`,`date`,`repo`,`weather`,`statistic`,`arithmetic`,`unrouted`],ie=`The sub-claim list is empty. Add at least one sub-claim before confirming, or go back and re-analyse the post.`,ae=0;function oe(){return ae+=1,`sc-${String(ae).padStart(2,`0`)}`}function se(e,t,n,r){let i=t.map(e=>({...e})),a=document.createElement(`section`);a.className=`correction-ui`,a.setAttribute(`aria-label`,`Sub-claim review and correction`);let o=document.createElement(`h2`);o.className=`correction-heading`,o.textContent=`Review sub-claims`,a.appendChild(o);let s=document.createElement(`div`);s.className=`correction-highlight-zone`,s.setAttribute(`aria-label`,`Original post with highlighted span`),a.appendChild(s);let c=document.createElement(`ul`);c.className=`correction-card-list`,c.setAttribute(`aria-label`,`Sub-claim cards`),a.appendChild(c);let l=document.createElement(`div`);l.className=`correction-toolbar`;let u=document.createElement(`button`);u.type=`button`,u.textContent=`＋ Add sub-claim`,u.className=`correction-btn correction-btn--add`,u.addEventListener(`click`,()=>{let e={id:oe(),span:[0,0],text:``,domain:`unrouted`,statedValue:null,unit:null,entities:{},dateExpr:null,arithmeticOperands:null,unroutedReason:`Manually added`,userEdited:!0,originalExtraction:null};i=[...i,e],p()});let d=document.createElement(`button`);d.type=`button`,d.textContent=`Confirm and start audit`,d.className=`correction-btn correction-btn--confirm`;let f=document.createElement(`p`);f.className=`correction-error`,f.setAttribute(`role`,`alert`),f.setAttribute(`aria-live`,`assertive`),f.hidden=!0,d.addEventListener(`click`,()=>{i.length===0?(f.textContent=ie,f.hidden=!1):(f.hidden=!0,r.onConfirm(i.map(e=>({...e}))))}),l.append(u,d),a.append(l,f),e.appendChild(a);function p(){c.innerHTML=``,f.hidden=!0;for(let e=0;e<i.length;e++)c.appendChild(h(i[e],e))}function m(e){s.innerHTML=``;let[t,r]=e.span;if(t===r||t<0||r>n.length){let e=document.createElement(`em`);e.textContent=`(No span selected)`,s.appendChild(e);return}let i=document.createTextNode(n.slice(0,t)),a=document.createElement(`mark`);a.className=`correction-span-mark`,a.textContent=n.slice(t,r);let o=document.createTextNode(n.slice(r));s.append(i,a,o)}function h(e,t){let n=document.createElement(`li`);n.className=`correction-card`,n.setAttribute(`data-id`,e.id);let r=document.createElement(`div`);r.className=`correction-card-header`;let a=document.createElement(`span`);a.className=`correction-card-id`,a.textContent=e.id;let o=document.createElement(`span`);o.className=`correction-card-domain correction-card-domain--${e.domain}`,o.textContent=e.domain,e.userEdited&&(o.title=`User-edited`);let s=document.createElement(`span`);s.className=`correction-card-edited-flag`,s.hidden=!e.userEdited,s.textContent=`✎ edited`,r.append(a,o,s),n.addEventListener(`mouseenter`,()=>m(e)),n.addEventListener(`focusin`,()=>m(e));let c=document.createElement(`p`);c.className=`correction-card-text`,c.textContent=e.text||`(empty)`;let l=null;if(e.userEdited&&e.originalExtraction){l=document.createElement(`details`),l.className=`correction-card-original`;let t=document.createElement(`summary`);t.textContent=`Original extraction`;let n=document.createElement(`p`);n.textContent=e.originalExtraction.text;let r=document.createElement(`p`);r.textContent=`Domain: ${e.originalExtraction.domain}`,l.append(t,n,r)}let u=document.createElement(`div`);u.className=`correction-card-actions`;let d=document.createElement(`button`);d.type=`button`,d.textContent=`Edit`,d.className=`correction-btn correction-btn--edit`,d.setAttribute(`aria-label`,`Edit sub-claim ${e.id}`),d.addEventListener(`click`,()=>g(e,t));let f=document.createElement(`button`);f.type=`button`,f.textContent=`Split`,f.className=`correction-btn correction-btn--split`,f.setAttribute(`aria-label`,`Split sub-claim ${e.id}`),f.addEventListener(`click`,()=>_(e,t));let p=document.createElement(`button`);p.type=`button`,p.textContent=`Merge ↓`,p.className=`correction-btn correction-btn--merge`,p.setAttribute(`aria-label`,`Merge sub-claim ${e.id} with next`),p.disabled=t===i.length-1,p.addEventListener(`click`,()=>v(t));let h=document.createElement(`button`);return h.type=`button`,h.textContent=`Delete`,h.className=`correction-btn correction-btn--delete`,h.setAttribute(`aria-label`,`Delete sub-claim ${e.id}`),h.addEventListener(`click`,()=>y(t)),u.append(d,f,p,h),n.append(r,c),l&&n.appendChild(l),n.appendChild(u),n}function g(e,t){let n=ce(),r=document.createElement(`div`);r.className=`correction-modal`,r.setAttribute(`role`,`dialog`),r.setAttribute(`aria-modal`,`true`),r.setAttribute(`aria-label`,`Edit sub-claim ${e.id}`);let a=document.createElement(`h3`);a.textContent=`Edit ${e.id}`;let o=k(`Assertion text`,`edit-text`),s=document.createElement(`textarea`);s.id=`edit-text`,s.rows=3,s.className=`correction-modal-textarea`,s.value=e.text;let c=k(`Domain tag`,`edit-domain`),l=document.createElement(`select`);l.id=`edit-domain`,l.className=`correction-modal-select`;for(let t of re){let n=document.createElement(`option`);n.value=t,n.textContent=t,n.selected=t===e.domain,l.appendChild(n)}let u=k(`Stated value (number or blank)`,`edit-val`),d=document.createElement(`input`);d.type=`text`,d.id=`edit-val`,d.className=`correction-modal-input`,d.value=e.statedValue===null?``:String(e.statedValue);let f=k(`Unit`,`edit-unit`),m=document.createElement(`input`);m.type=`text`,m.id=`edit-unit`,m.className=`correction-modal-input`,m.value=e.unit??``;let h=k(`Date expression`,`edit-date`),g=document.createElement(`input`);g.type=`text`,g.id=`edit-date`,g.className=`correction-modal-input`,g.value=e.dateExpr??``;let _=document.createElement(`div`);_.className=`correction-modal-btnrow`;let v=document.createElement(`button`);v.type=`button`,v.textContent=`Save`,v.className=`correction-btn correction-btn--save`,v.addEventListener(`click`,()=>{let r=d.value.trim(),a=e.userEdited?e.originalExtraction??A(e):A(e),o={...e,text:s.value,domain:l.value,statedValue:r===``?null:parseFloat(r)||null,unit:m.value.trim()||null,dateExpr:g.value.trim()||null,userEdited:!0,originalExtraction:a};i=i.map((e,n)=>n===t?o:e),document.body.removeChild(n),p()});let y=document.createElement(`button`);y.type=`button`,y.textContent=`Cancel`,y.className=`correction-btn correction-btn--cancel`,y.addEventListener(`click`,()=>{document.body.removeChild(n)}),_.append(v,y),r.append(a,o,s,c,l,u,d,f,m,h,g,_),n.appendChild(r),document.body.appendChild(n),s.focus()}function _(e,t){let n=ce(),r=document.createElement(`div`);r.className=`correction-modal`,r.setAttribute(`role`,`dialog`),r.setAttribute(`aria-modal`,`true`),r.setAttribute(`aria-label`,`Split sub-claim ${e.id}`);let a=document.createElement(`h3`);a.textContent=`Split ${e.id}`;let o=document.createElement(`p`);o.textContent=`Enter the first part's text. The second part will contain the remainder.`;let s=k(`First part text`,`split-text`),c=document.createElement(`textarea`);c.id=`split-text`,c.rows=2,c.className=`correction-modal-textarea`,c.value=e.text,c.setAttribute(`aria-describedby`,`split-instructions`),o.id=`split-instructions`;let l=document.createElement(`div`);l.className=`correction-modal-btnrow`;let u=document.createElement(`button`);u.type=`button`,u.textContent=`Split`,u.className=`correction-btn correction-btn--split`,u.addEventListener(`click`,()=>{let r=c.value.trim(),a=e.text.startsWith(r)?e.text.slice(r.length).trim():e.text,o=e.userEdited?e.originalExtraction??A(e):A(e),s={...e,text:r,userEdited:!0,originalExtraction:o},l={id:oe(),span:e.span,text:a,domain:e.domain,statedValue:null,unit:null,entities:{},dateExpr:null,arithmeticOperands:null,unroutedReason:e.domain===`unrouted`?e.unroutedReason??`Split from another sub-claim`:null,userEdited:!0,originalExtraction:o},u=[...i];u.splice(t,1,s,l),i=u,document.body.removeChild(n),p()});let d=document.createElement(`button`);d.type=`button`,d.textContent=`Cancel`,d.className=`correction-btn correction-btn--cancel`,d.addEventListener(`click`,()=>{document.body.removeChild(n)}),l.append(u,d),r.append(a,o,s,c,l),n.appendChild(r),document.body.appendChild(n),c.focus()}function v(e){if(e>=i.length-1)return;let t=i[e],n=i[e+1],r=t.userEdited?t.originalExtraction??A(t):A(t),a={...t,text:`${t.text} ${n.text}`.trim(),span:[Math.min(t.span[0],n.span[0]),Math.max(t.span[1],n.span[1])],statedValue:t.statedValue??n.statedValue,unit:t.unit??n.unit,dateExpr:t.dateExpr??n.dateExpr,entities:{...n.entities,...t.entities},userEdited:!0,originalExtraction:r},o=[...i];o.splice(e,2,a),i=o,p()}function y(e){i=i.filter((t,n)=>n!==e),p()}return p(),()=>{e.removeChild(a)}}function ce(){let e=document.createElement(`div`);return e.className=`correction-modal-overlay`,e.setAttribute(`aria-modal`,`true`),e}function k(e,t){let n=document.createElement(`label`);return n.htmlFor=t,n.textContent=e,n.className=`correction-modal-label`,n}function A(e){return{text:e.text,span:e.span,domain:e.domain,statedValue:e.statedValue,unit:e.unit,entities:{...e.entities},dateExpr:e.dateExpr}}function le(e,t){let n={auditId:crypto.randomUUID(),createdAt:new Date().toISOString().replace(/\.\d+Z$/,`Z`),originalText:t,subClaims:e.map((e,t)=>({...e,id:`sc-${String(t+1).padStart(2,`0`)}`}))};return Object.freeze(n)}var ue={supported:`Supported`,contradicted:`Contradicted`,partially_supported:`Partially supported`,unverifiable:`Unverifiable`,source_error:`Source error`};function j(e){return ue[e]}var de={no_organ:`No verifier is available for this type of claim.`,unknown_symbol:`The asset symbol in the claim is not recognised.`,unknown_date:`The date in the claim could not be resolved to a calendar date.`,ambiguous_date:`The date expression in the claim matches more than one calendar date.`,missing_operands:`The arithmetic in the claim is incomplete — operands are missing.`,rate_limited:`The data source temporarily refused the request (rate limit reached).`,timeout:`The data source did not respond in time.`,http_error:`The data source returned an unexpected error response.`,parse_error:`The data source returned a response that could not be read.`,future_date:`The claimed date is in the future; historical data is not yet available.`,pre_listing_date:`The claimed date is before the asset was first listed on the exchange.`,no_country:`No country could be identified from the claim.`,repo_not_found:`The GitHub repository named in the claim was not found.`,no_star_history:`GitHub does not expose historical star counts — the star-growth claim cannot be verified.`,missing_repo_ref:`The claim does not contain enough information to identify a specific repository.`,ambiguous_repo_ref:`The claim could refer to more than one repository.`,no_language_data:`The repository has no primary language listed on GitHub.`,place_not_found:`The place name in the claim could not be located by the geocoding service.`,ambiguous_place:`The place name matches multiple locations; the claim cannot be settled without more specificity.`,hourly_not_available:`Only daily weather aggregates are available; hour-level precision cannot be confirmed.`,data_not_yet_available:`Weather data for the requested date is not yet in the archive.`,date_out_of_range:`The requested date is outside the range covered by the weather archive.`,missing_year:`No year was found in the claim; a specific year is required.`,missing_country:`No country could be identified from the claim, or the named country is not in the reference table.`,ambiguous_country:`The country name in the claim could refer to more than one country.`,unknown_indicator:`The statistical indicator in the claim is not in the supported indicator list.`,no_value_for_year:`The World Bank database has no value for the requested country and year.`};function fe(e){return e===null?``:de[e]??`Reason: ${e}`}var pe={source_disagreement:`Two data sources gave different values for this claim; the organ used the primary source.`,quantity_mismatch:`The claimed quantity does not match the quantity that the data source actually measures. The post may be conflating two different values.`,weekend_only_arithmetic:`The duration calculation covers only weekend days. Business-day counts may differ.`,ambiguous_anchor:`The reference date for this calculation is ambiguous; the organ used the most likely interpretation.`};function me(e){return pe[e]??`Note: ${e}`}var he={market:`Market Organ (Kraken)`,fx:`FX Organ (Frankfurter)`,calendar:`Calendar Organ (Nager.Date)`,repo:`Repo Organ (GitHub)`,sky:`Sky Organ (Open-Meteo)`,statistics:`Statistics Organ (World Bank)`,abacus:`Abacus (local recomputation)`,router:`Router (no organ)`};function ge(e){return he[e]??e}var _e={"Could not audit":`No data sources were reachable during this audit.`,Supported:`Every sub-claim checked out against the source data.`,"Mostly supported":`Every sub-claim was at least partially supported; none were contradicted.`,Contradicted:`Every sub-claim was contradicted by the source data.`,"Mostly unverifiable":`More than half of the sub-claims could not be settled with public data.`,Mixed:`The sub-claims returned a mix of verdicts. See the rows below for detail.`};function ve(e){return _e[e]}var ye={supported:`verdict-supported`,contradicted:`verdict-contradicted`,partially_supported:`verdict-partial`,unverifiable:`verdict-unverifiable`,source_error:`verdict-source-error`};function be(e){return ye[e]}function M(e,t,n){let r=document.createElement(e);if(t)for(let[e,n]of Object.entries(t))e===`class`?r.className=n:r.setAttribute(e,n);if(n)for(let e of n)typeof e==`string`?r.appendChild(document.createTextNode(e)):r.appendChild(e);return r}function xe(e){return document.createTextNode(e)}function Se(e){return e?e.slice(0,16)+`…`:``}function Ce(e){let t=e.tolerance;return t?t.kind===`relative`?`±${(t.value*100).toFixed(2)}%`:`±${t.value} ${t.unit}`:`none`}function we(e){let{label:t,counts:n}=e.headline,r=[n.supported>0?`${n.supported} supported`:null,n.partially_supported>0?`${n.partially_supported} partially supported`:null,n.contradicted>0?`${n.contradicted} contradicted`:null,n.unverifiable>0?`${n.unverifiable} unverifiable`:null,n.source_error>0?`${n.source_error} source error`:null].filter(Boolean).join(` · `),i=M(`section`,{class:`report-headline`});i.setAttribute(`aria-label`,`Audit headline`);let a=M(`h2`,{class:`report-headline__label`});a.textContent=t;let o=M(`p`,{class:`report-headline__counts`,"aria-live":`polite`});o.textContent=r||`0 rows`;let s=M(`p`,{class:`report-headline__desc`});return s.textContent=ve(t),i.append(a,o,s),i}function Te(e){let t=M(`section`,{class:`report-original-text`});t.setAttribute(`aria-label`,`Audited text`);let n=M(`h3`);n.textContent=`Audited text`;let r=M(`pre`,{class:`report-original-text__body`});return r.setAttribute(`aria-label`,`Original claim text`),r.textContent=e.originalText,t.append(n,r),t}function Ee(e){if(e.consistencyNotes.length===0)return null;let t=M(`section`,{class:`report-consistency-notes`});t.setAttribute(`aria-label`,`Cross-claim consistency notes`);let n=M(`h3`);n.textContent=`Consistency notes`;let r=M(`ul`);for(let t of e.consistencyNotes){let e=M(`li`,{class:`consistency-note consistency-note--${t.kind}`});e.textContent=t.text,r.appendChild(e)}return t.append(n,r),t}function De(e){let t=M(`details`,{class:`seam-layer`}),n=M(`summary`,{class:`seam-layer__toggle`});n.textContent=`Show evidence seam`,t.appendChild(n);let r=M(`div`,{class:`seam-layer__body`}),i=M(`dl`,{class:`seam-meta`}),a=(e,t,n=!1)=>{let r=M(`dt`);r.textContent=e;let a=M(`dd`);if(n){let e=M(`code`);e.textContent=t,a.appendChild(e)}else a.textContent=t;i.append(r,a)};a(`Source`,e.provenance.source),a(`Request URL`,e.provenance.requestUrl,!0),a(`Fetched at`,e.provenance.fetchedAt),a(`Tolerance`,Ce(e)),e.provenance.fromCache&&a(`Cache`,`Served from session cache`),e.provenance.fixture&&a(`Mode`,`Recorded fixture (demo mode — fetch time is the original recorded time)`),r.appendChild(i);let o=M(`p`,{class:`seam-layer__excerpt-label`});o.textContent=`Raw response excerpt:`,r.appendChild(o);let s=M(`pre`,{class:`seam-layer__excerpt`});s.setAttribute(`aria-label`,`Raw response excerpt`),s.textContent=e.provenance.rawExcerpt||`(empty)`,r.appendChild(s);let c=M(`p`,{class:`seam-layer__hash`});if(e.provenance.rawSha256){let t=M(`abbr`);t.title=e.provenance.rawSha256,t.textContent=Se(e.provenance.rawSha256),c.textContent=`SHA-256: `,c.appendChild(t),c.appendChild(xe(` (hover or focus for full value)`))}else c.textContent=`No hash — ${e.provenance.rawSha256NullReason??`local recomputation; no source response to hash.`}`,c.className+=` seam-layer__hash--local`;return r.appendChild(c),t.appendChild(r),t}function Oe(e,t){let n=e.packet,r=e.subClaim,i=n?.verdict??`unverifiable`,a=n?.reason??`no_organ`,o=M(`article`,{class:`report-row report-row--${i}`,id:r.id});o.setAttribute(`aria-label`,`Sub-claim ${r.id}: ${j(i)}`);let s=M(`div`,{class:`report-row__summary`}),c=M(`span`,{class:`verdict-chip ${be(i)}`,role:`img`,"aria-label":`Verdict: ${j(i)}`});c.textContent=j(i),s.appendChild(c);let l=M(`div`,{class:`report-row__text`}),[u,d]=r.span;if(u>=0&&d<=t.length&&u<=d){let e=t.slice(0,u),n=t.slice(u,d),r=t.slice(d);e&&l.appendChild(xe(`"${e}`));let i=M(`mark`,{class:`span-highlight`});i.textContent=n,l.appendChild(i),r&&l.appendChild(xe(`${r}"`))}else l.textContent=r.text;if(s.appendChild(l),n&&n.claimedValue!==null&&n.observedValue!==null&&(i!==`partially_supported`||a!==`ambiguous_place`)){let e=M(`div`,{class:`report-row__values`}),t=n.unit??``;e.textContent=`Claimed: ${n.claimedValue} ${t}  ·  Observed: ${n.observedValue} ${t}`,s.appendChild(e)}else if(n&&i===`partially_supported`&&a===`ambiguous_place`){let e=M(`div`,{class:`report-row__values report-row__values--no-numbers`});e.textContent=`No measured values — place name is ambiguous. See evidence seam for candidate locations.`,s.appendChild(e)}let f=M(`div`,{class:`report-row__organ`});if(f.textContent=`Organ: ${ge(n?.organ??`router`)}`,s.appendChild(f),(i===`unverifiable`||i===`source_error`)&&a!==null){let e=M(`p`,{class:`report-row__reason`});e.textContent=fe(a),e.setAttribute(`aria-live`,`polite`),s.appendChild(e)}if(o.appendChild(s),e.displayNotes.length>0){let t=M(`ul`,{class:`report-row__notes`});for(let n of e.displayNotes){let e=M(`li`);e.textContent=n,t.appendChild(e)}o.appendChild(t)}return n&&o.appendChild(De(n)),o}function ke(e,t){e.innerHTML=``;let n=M(`div`,{class:`boltseam-report`});n.setAttribute(`role`,`main`),n.setAttribute(`aria-label`,`Audit report`),n.appendChild(we(t)),n.appendChild(Te(t));let r=Ee(t);r&&n.appendChild(r);let i=M(`section`,{class:`report-rows`});i.setAttribute(`aria-label`,`Sub-claim audit rows`);for(let e of t.rows)i.appendChild(Oe(e,t.originalText));return n.appendChild(i),t.rows.length>20&&Ae(i,t.rows.length),e.appendChild(n),()=>{e.removeChild(n)}}function Ae(e,t){let n=M(`button`,{class:`report-rows__show-all`});n.textContent=`Showing 20 of ${t} sub-claims — show all`,n.setAttribute(`aria-expanded`,`false`);let r=!1,i=Array.from(e.querySelectorAll(`.report-row`));for(let e=20;e<i.length;e++)i[e].hidden=!0;n.addEventListener(`click`,()=>{r=!r;for(let e=20;e<i.length;e++)i[e].hidden=!r;n.textContent=r?`Showing all ${t} sub-claims — collapse`:`Showing 20 of ${t} sub-claims — show all`,n.setAttribute(`aria-expanded`,String(r))}),e.appendChild(n)}function N(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function je(e){let t=e.tolerance;return t?t.kind===`relative`?`±${(t.value*100).toFixed(2)}%`:`±${t.value} ${t.unit}`:`none`}function Me(e,t){let n=e.packet,r=e.subClaim,i=n?.verdict??`unverifiable`,a=n?.reason??`no_organ`,o=N(j(i)),s=N(be(i)),c=``,[l,u]=r.span;c=l>=0&&u<=t.length&&l<=u?`<span class="ctx-before">${N(t.slice(0,l))}</span><mark class="span-highlight">${N(t.slice(l,u))}</mark><span class="ctx-after">${N(t.slice(u))}</span>`:N(r.text);let d=``;if(n&&n.claimedValue!==null&&n.observedValue!==null&&(i!==`partially_supported`||a!==`ambiguous_place`)){let e=N(n.unit??``);d=`<div class="report-row__values">
      Claimed: ${N(String(n.claimedValue))} ${e}
      &nbsp;·&nbsp;
      Observed: ${N(String(n.observedValue))} ${e}
    </div>`}else n&&i===`partially_supported`&&a===`ambiguous_place`&&(d=`<div class="report-row__values report-row__values--no-numbers">
      No measured values — place name is ambiguous. See evidence seam for candidate locations.
    </div>`);let f=``;(i===`unverifiable`||i===`source_error`)&&a!==null&&(f=`<p class="report-row__reason">${N(fe(a))}</p>`);let p=``;e.displayNotes.length>0&&(p=`<ul class="report-row__notes">${e.displayNotes.map(e=>`<li>${N(e)}</li>`).join(`
`)}</ul>`);let m=``;if(n){let e=n.provenance,t=e.rawSha256?`<abbr title="${N(e.rawSha256)}">${N(e.rawSha256.slice(0,16))}…</abbr> (full value in title attribute)`:`<span class="seam-layer__hash--local">No hash — ${N(e.rawSha256NullReason??`local recomputation`)}</span>`,r=e.fromCache?`<dt>Cache</dt><dd>Served from session cache</dd>`:``,i=e.fixture?`<dt>Mode</dt><dd>Recorded fixture — fetch time is the original recorded time</dd>`:``;m=`
    <details class="seam-layer">
      <summary class="seam-layer__toggle">Show evidence seam</summary>
      <div class="seam-layer__body">
        <dl class="seam-meta">
          <dt>Source</dt><dd>${N(e.source)}</dd>
          <dt>Request URL</dt><dd><code>${N(e.requestUrl)}</code></dd>
          <dt>Fetched at</dt><dd>${N(e.fetchedAt)}</dd>
          <dt>Tolerance</dt><dd>${N(je(n))}</dd>
          ${r}
          ${i}
        </dl>
        <p class="seam-layer__excerpt-label">Raw response excerpt:</p>
        <pre class="seam-layer__excerpt" aria-label="Raw response excerpt">${N(e.rawExcerpt||`(empty)`)}</pre>
        <p class="seam-layer__hash">SHA-256: ${t}</p>
      </div>
    </details>`}return`
  <article class="report-row report-row--${N(i)}" id="${N(r.id)}"
    aria-label="Sub-claim ${N(r.id)}: ${o}">
    <div class="report-row__summary">
      <span class="verdict-chip ${s}"
        role="img" aria-label="Verdict: ${o}">${o}</span>
      <div class="report-row__text">${c}</div>
      ${d}
      <div class="report-row__organ">Organ: ${N(ge(n?.organ??`router`))}</div>
      ${f}
    </div>
    ${p}
    ${m}
  </article>`}var Ne=`
/* Boltseam static export — self-contained, no external requests */
*, *::before, *::after { box-sizing: border-box; }
body {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 1rem;
  line-height: 1.5;
  color: #1a1a1a;
  background: #fafafa;
  margin: 0;
  padding: 1rem;
}
.boltseam-report { max-width: 56rem; margin: 0 auto; }
h2, h3 { margin: 1.5rem 0 0.5rem; }
.report-headline { background: #fff; border: 1px solid #e0e0e0; border-radius: 6px; padding: 1rem; margin-bottom: 1rem; }
.report-headline__label { font-size: 1.5rem; margin: 0 0 0.25rem; }
.report-headline__counts { font-size: 1rem; color: #555; margin: 0 0 0.25rem; }
.report-headline__desc { font-size: 0.9rem; color: #777; margin: 0; }
.report-original-text { background: #fff; border: 1px solid #e0e0e0; border-radius: 6px; padding: 1rem; margin-bottom: 1rem; }
.report-original-text__body { white-space: pre-wrap; word-break: break-word; background: #f4f4f4; padding: 0.75rem; border-radius: 4px; font-size: 0.9rem; }
.report-consistency-notes { background: #fffbe6; border: 1px solid #f0d050; border-radius: 6px; padding: 1rem; margin-bottom: 1rem; }
.report-rows { display: flex; flex-direction: column; gap: 0.75rem; }
.report-row { background: #fff; border: 1px solid #e0e0e0; border-radius: 6px; padding: 0.75rem; }
.report-row__summary { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: flex-start; }
.verdict-chip { display: inline-block; padding: 0.2em 0.6em; border-radius: 3px; font-size: 0.85rem; font-weight: 600; }
.verdict-supported { background: #d4f4dd; color: #1a6b30; }
.verdict-contradicted { background: #fddede; color: #8b1a1a; }
.verdict-partial { background: #fff3cd; color: #856404; }
.verdict-unverifiable { background: #e8e8e8; color: #444; }
.verdict-source-error { background: #ffe5cc; color: #7a3200; }
.report-row__text { flex: 1 1 100%; font-size: 0.95rem; line-height: 1.6; word-break: break-word; }
.span-highlight { background: #fff3b0; padding: 0 2px; border-radius: 2px; }
.report-row__values { flex: 1 1 100%; font-size: 0.85rem; color: #444; }
.report-row__organ { font-size: 0.8rem; color: #888; }
.report-row__reason { font-size: 0.9rem; color: #555; margin: 0.5rem 0 0; }
.report-row__notes { margin: 0.5rem 0 0; padding-left: 1.25rem; font-size: 0.85rem; color: #555; }
.seam-layer { margin-top: 0.75rem; }
.seam-layer__toggle { cursor: pointer; font-size: 0.85rem; color: #2563eb; }
.seam-layer__body { margin-top: 0.5rem; }
.seam-meta { display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 0.75rem; font-size: 0.8rem; margin: 0 0 0.5rem; }
.seam-meta dt { font-weight: 600; color: #555; }
.seam-meta dd { margin: 0; word-break: break-all; }
.seam-layer__excerpt-label { font-size: 0.8rem; color: #666; margin: 0; }
.seam-layer__excerpt { font-size: 0.75rem; background: #f4f4f4; padding: 0.5rem; border-radius: 3px; overflow-x: auto; white-space: pre-wrap; word-break: break-word; max-height: 12rem; overflow-y: auto; }
.seam-layer__hash { font-size: 0.8rem; color: #666; }
.seam-layer__hash--local { font-style: italic; }
.consistency-note { margin: 0.25rem 0; font-size: 0.9rem; }
@media (max-width: 400px) {
  body { padding: 0.5rem; }
  .report-row__summary { flex-direction: column; }
  .seam-meta { grid-template-columns: 1fr; }
}
`;function Pe(e){let{headline:t,rows:n,originalText:r,consistencyNotes:i,auditId:a,createdAt:o}=e,{label:s,counts:c}=t,l=[c.supported>0?`${c.supported} supported`:null,c.partially_supported>0?`${c.partially_supported} partially supported`:null,c.contradicted>0?`${c.contradicted} contradicted`:null,c.unverifiable>0?`${c.unverifiable} unverifiable`:null,c.source_error>0?`${c.source_error} source error`:null].filter(Boolean).join(` · `),u=i.length>0?`<section class="report-consistency-notes" aria-label="Consistency notes">
          <h3>Consistency notes</h3>
          <ul>${i.map(e=>`<li class="consistency-note consistency-note--${N(e.kind)}">${N(e.text)}</li>`).join(`
`)}</ul>
        </section>`:``,d=n.map(e=>Me(e,r)).join(`
`),f=JSON.stringify(e,null,2).replace(/<\/script>/gi,`<\\/script>`);return`<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Boltseam audit — ${N(a)}</title>
<style>
${Ne}
</style>
</head>
<body>
<div class="boltseam-report" role="main" aria-label="Audit report">

  <section class="report-headline" aria-label="Audit headline">
    <h2 class="report-headline__label">${N(s)}</h2>
    <p class="report-headline__counts">${N(l||`0 rows`)}</p>
    <p class="report-headline__desc">${N(ve(s))}</p>
  </section>

  <section class="report-original-text" aria-label="Audited text">
    <h3>Audited text</h3>
    <!-- BEGIN AUDITED TEXT -->
    <pre class="report-original-text__body" aria-label="Original claim text">${N(r)}</pre>
    <!-- END AUDITED TEXT -->
  </section>

  ${u}

  <section class="report-rows" aria-label="Sub-claim audit rows">
    ${d}
  </section>

  <footer>
    <p style="font-size:0.75rem;color:#aaa;margin-top:1.5rem;">
      Audit ID: ${N(a)} · Created: ${N(o)} ·
      Generated by Boltseam (fixture timestamps shown as recorded; no freshness upgrade)
    </p>
  </footer>

</div>

<!-- Machine-readable audit data (internal codes may appear here; Req 6.1) -->
<script type="application/json" id="boltseam-report-data">
${f}
<\/script>
</body>
</html>`}function Fe(e){let t=Pe(e);try{let n=new Blob([t],{type:`text/html;charset=utf-8`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=`boltseam-audit-${e.auditId.slice(0,8)}.html`,document.body.appendChild(i),i.click(),document.body.removeChild(i),URL.revokeObjectURL(r)}catch{}return t}var Ie=`
/* ── Boltseam report layout ────────────────────────────────────────────── */
.boltseam-report {
  max-width: 56rem;
  margin: 0 auto;
  padding: 1rem;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 1rem;
  line-height: 1.5;
  color: #1a1a1a;
}

/* Audit progress section */
.audit-progress {
  max-width: 56rem;
  margin: 1rem auto;
  padding: 1rem;
  background: #f9f9f9;
  border: 1px solid #ddd;
  border-radius: 6px;
}
.audit-progress h2 {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
  color: #333;
}
.sub-claim-status-list {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
  font-size: 0.85rem;
  color: #555;
}
.sub-claim-status-list li {
  padding: 0.25rem 0;
  border-bottom: 1px solid #e8e8e8;
}
.sub-claim-status-list li:last-child {
  border-bottom: none;
}

/* Download button */
.download-export-button {
  display: inline-block;
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.5rem 1rem;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  margin: 0 0 1rem;
}
.download-export-button:hover {
  background: #1d4ed8;
}
.download-export-button:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

/* Error section */
.audit-error {
  max-width: 56rem;
  margin: 1rem auto;
  padding: 1rem;
  background: #fef2f2;
  border: 1px solid #fca5a5;
  border-radius: 6px;
}
.audit-error h2 {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
  color: #991b1b;
}
.audit-error p {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
  color: #7f1d1d;
}
.audit-error pre {
  margin: 0.5rem 0 0;
  padding: 0.5rem;
  background: #fff;
  border: 1px solid #fca5a5;
  border-radius: 4px;
  font-size: 0.75rem;
  color: #7f1d1d;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Headline */
.report-headline {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}
.report-headline__label {
  font-size: 1.5rem;
  margin: 0 0 0.25rem;
}
.report-headline__counts {
  font-size: 1rem;
  color: #555;
  margin: 0 0 0.25rem;
}
.report-headline__desc {
  font-size: 0.9rem;
  color: #777;
  margin: 0;
}

/* Original text */
.report-original-text {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}
.report-original-text__body {
  white-space: pre-wrap;
  word-break: break-word;
  background: #f4f4f4;
  padding: 0.75rem;
  border-radius: 4px;
  font-size: 0.9rem;
  margin: 0;
}

/* Consistency notes */
.report-consistency-notes {
  background: #fffbe6;
  border: 1px solid #f0d050;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
}

/* Row list */
.report-rows {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

/* Individual row */
.report-row {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.75rem;
}
.report-row__summary {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: flex-start;
}

/* Verdict chips */
.verdict-chip {
  display: inline-block;
  padding: 0.2em 0.6em;
  border-radius: 3px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}
.verdict-supported    { background: #d4f4dd; color: #1a6b30; }
.verdict-contradicted { background: #fddede; color: #8b1a1a; }
.verdict-partial      { background: #fff3cd; color: #856404; }
.verdict-unverifiable { background: #e8e8e8; color: #444; }
.verdict-source-error { background: #ffe5cc; color: #7a3200; }

/* Sub-claim text */
.report-row__text {
  flex: 1 1 100%;
  font-size: 0.95rem;
  line-height: 1.6;
  word-break: break-word;
}
.span-highlight {
  background: #fff3b0;
  padding: 0 2px;
  border-radius: 2px;
}

.report-row__values { flex: 1 1 100%; font-size: 0.85rem; color: #444; }
.report-row__values--no-numbers { font-style: italic; color: #666; }
.report-row__organ  { font-size: 0.8rem; color: #888; }
.report-row__reason { font-size: 0.9rem; color: #555; margin: 0.5rem 0 0; }
.report-row__notes  {
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
  font-size: 0.85rem;
  color: #555;
}

/* Seam layer */
.seam-layer { margin-top: 0.75rem; }
.seam-layer__toggle {
  cursor: pointer;
  font-size: 0.85rem;
  color: #2563eb;
  text-decoration: underline;
}
.seam-layer__toggle:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.seam-layer__body { margin-top: 0.5rem; }
.seam-meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.25rem 0.75rem;
  font-size: 0.8rem;
  margin: 0 0 0.5rem;
}
.seam-meta dt { font-weight: 600; color: #555; }
.seam-meta dd { margin: 0; word-break: break-all; }
.seam-layer__excerpt-label { font-size: 0.8rem; color: #666; margin: 0; }
.seam-layer__excerpt {
  font-size: 0.75rem;
  background: #f4f4f4;
  padding: 0.5rem;
  border-radius: 3px;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 12rem;
  overflow-y: auto;
}
.seam-layer__hash { font-size: 0.8rem; color: #666; }
.seam-layer__hash--local { font-style: italic; }

/* Pagination */
.report-rows__show-all {
  align-self: flex-start;
  background: none;
  border: 1px solid #2563eb;
  border-radius: 4px;
  color: #2563eb;
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.4em 0.8em;
}
.report-rows__show-all:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

/* 360 px narrow-viewport adjustments (Req 6.3) */
@media (max-width: 400px) {
  .boltseam-report { padding: 0.5rem; }
  .report-row__summary { flex-direction: column; }
  .seam-meta { grid-template-columns: 1fr; }
  .report-headline__label { font-size: 1.2rem; }
}
`,Le=!1;function Re(){if(Le||typeof document>`u`)return;let e=document.createElement(`style`);e.id=`boltseam-report-styles`,e.textContent=Ie,document.head.appendChild(e),Le||=!0}var ze=class{_responses=new Map;_rateLimitedHosts=new Set;get(e){return this._responses.get(e)}set(e,t){this._responses.set(e,t)}latchRateLimit(e){let t=new URL(e).origin;this._rateLimitedHosts.add(t)}isRateLimited(e){let t=new URL(e).origin;return this._rateLimitedHosts.has(t)}};function P(e,t,n,r){let i=Be(t,n),a=Math.abs(e-t);if(a<=i)return{verdict:`supported`,delta:a,band:i};if(r!==void 0){let[t,n]=r;if(e>=t&&e<=n)return{verdict:`partially_supported`,delta:a,band:i}}return{verdict:`contradicted`,delta:a,band:i}}function Be(e,t){return t.kind===`relative`?t.value*Math.abs(e):t.value}var F=class extends Error{constructor(e){super(`rate_limited: ${new URL(e).origin}`),Object.defineProperty(this,"name",{value:`RateLimitedError`})}},I=class extends Error{status;constructor(e,t){super(`HTTP ${e} from ${t}`),this.status=e,Object.defineProperty(this,"name",{value:`SourceFetchError`})}},Ve=[500,1e3];async function L(e,t,n){if(t.isRateLimited(e))throw new F(e);let r=t.get(e);if(r!==void 0)return{...r,fromCache:!0};let i;for(let r=0;r<=1;r++){if(r>0&&await He(Ve[r-1]??500),n.aborted)throw Error(`aborted`);try{let r=await fetch(e,{signal:n});if(r.status===429)throw t.latchRateLimit(e),new F(e);if(!r.ok)throw new I(r.status,e);let i={url:e,body:await r.text(),fetchedAt:new Date().toISOString().replace(/\.\d+Z$/,`Z`),status:r.status};return t.set(e,i),{...i,fromCache:!1}}catch(e){if(e instanceof F)throw e;i=e}}throw i}async function R(e){let t=typeof globalThis<`u`&&globalThis.crypto!==void 0&&globalThis.crypto.subtle!==void 0?globalThis.crypto.subtle:null;if(t!==null){let n=new TextEncoder().encode(e),r=await t.digest(`SHA-256`,n);return Array.from(new Uint8Array(r)).map(e=>e.toString(16).padStart(2,`0`)).join(``)}return(await Function(`return import("node:crypto")`)()).createHash(`sha256`).update(e,`utf8`).digest(`hex`)}function He(e){return new Promise(t=>setTimeout(t,e))}var Ue=class{_organs=new Map;_timeoutMs;constructor(e=1e4){this._timeoutMs=e}register(e){return this._organs.set(e.domain,e),this}async dispatch(e,t={}){let{timeoutMs:n=this._timeoutMs,onStatus:r,anchorDate:i=new Date().toISOString().slice(0,10)+`T00:00:00Z`,cache:a=new ze}=t,o=r??(()=>void 0),s=e.subClaims.map(e=>(o({subClaimId:e.id,status:`queued`}),this._dispatchOne(e,{anchorDate:i,cache:a},n,o)));return Promise.all(s)}async _dispatchOne(e,t,n,r){let i=this._organs.get(e.domain);if(i===void 0)return r({subClaimId:e.id,status:`done`}),Ge(e);r({subClaimId:e.id,status:`running`});let a=new AbortController,o=setTimeout(()=>a.abort(),n);try{let o={...t,signal:a.signal},s=await Promise.race([i.verify(e,o),qe(n,e.id)]);return r({subClaimId:e.id,status:`done`}),s}catch(t){let n=t instanceof Error&&t.message.startsWith(`organ-timeout:`);return r({subClaimId:e.id,status:`source_error`}),Ke(e,i.domain,n?`timeout`:`http_error`,t)}finally{clearTimeout(o)}}};function We(e){return{source:`router`,requestUrl:`boltseam://router/${e}`,fetchedAt:new Date().toISOString().replace(/\.\d+Z$/,`Z`),rawExcerpt:``,rawSha256:null,rawSha256NullReason:`no source fetch; generated by the router`}}function Ge(e){return{subClaimId:e.id,organ:`router`,verdict:`unverifiable`,reason:`no_organ`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:We(e.id)}}function Ke(e,t,n,r){return{subClaimId:e.id,organ:t,verdict:`source_error`,reason:n,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:We(e.id)}}function qe(e,t){return new Promise((n,r)=>setTimeout(()=>r(Error(`organ-timeout:${t}`)),e))}function Je(e){let{supported:t,partially_supported:n,contradicted:r,unverifiable:i,source_error:a}=e,o=t+n+r+i+a,s=t+n+r+i;if(a>0&&s===0||o===0)return`Could not audit`;if(r===0&&i===0&&a===0){if(t>0)return`Supported`;if(n>0)return`Mostly supported`}return r===o&&t===0&&n===0&&i===0&&a===0?`Contradicted`:i>o/2?`Mostly unverifiable`:`Mixed`}function Ye(e){let t={supported:0,partially_supported:0,contradicted:0,unverifiable:0,source_error:0};for(let n of e)t[n]+=1;return t}function Xe(e){let t=e.map(e=>({...e,displayNotes:[...e.displayNotes]})),n=[];return Qe(t,n),$e(t,n),et(t,n),{rows:t,consistencyNotes:n}}function Ze(e){let t=e.match(/Resolved:\s*(\d{4}-\d{2}-\d{2})/);if(t)return t[1];let n=e.match(/Date range:\s*(\d{4}-\d{2}-\d{2})/);if(n)return n[1];let r=e.match(/\b(\d{4}-\d{2}-\d{2})\b/);return r?r[1]:null}function Qe(e,t){let n=new Map;for(let t of e){let e=t.subClaim.dateExpr;if(!e||!t.packet)continue;let r=Ze(t.packet.provenance.rawExcerpt);r&&(n.has(e)||n.set(e,[]),n.get(e).push({row:t,resolved:r}))}for(let[e,r]of n){if(r.length<2)continue;let n=[...new Set(r.map(e=>e.resolved))];if(n.length<=1)continue;let i=r.map(e=>e.row.subClaim.id),a=r.map(e=>`${e.row.subClaim.id} (${e.row.packet.organ}): ${e.resolved}`).join(`; `),o=`Date expression "${e}" resolved differently by different organs: `+a+`. The two rows may be using different calendar assumptions.`;t.push({kind:`date_conflict`,rowIds:i,text:o});for(let t of r)t.row.displayNotes.push(`Date conflict: "${e}" resolved to ${t.resolved} by this organ, but to ${n.filter(e=>e!==t.resolved).join(`, `)} by another.`)}}function $e(e,t){for(let n of e)if(n.packet&&n.packet.notes.length!==0)for(let e of n.packet.notes){let r=me(e);n.displayNotes.includes(r)||n.displayNotes.push(r),(e===`quantity_mismatch`||e===`source_disagreement`)&&t.push({kind:e,rowIds:[n.subClaim.id],text:`${n.subClaim.id}: ${r}`})}}function et(e,t){let n=new Map;for(let t of e){let e=`${t.subClaim.span[0]}:${t.subClaim.span[1]}`;n.has(e)||n.set(e,[]),n.get(e).push(t)}for(let[,e]of n){if(e.length<2)continue;let n=e.map(e=>e.subClaim.id),r=`Sub-claims ${n.join(`, `)} cover the same span in the original text and may be auditing the same assertion twice. Both rows are shown; consider merging them in the correction UI.`;t.push({kind:`duplicate_span`,rowIds:n,text:r});for(let t of e){let e=n.filter(e=>e!==t.subClaim.id);t.displayNotes.push(`This sub-claim covers the same text span as ${e.join(`, `)}.`)}}}function tt(e,t){let n=new Map;for(let e of t)n.set(e.subClaimId,e);let{rows:r,consistencyNotes:i}=Xe(e.subClaims.map(e=>({subClaim:e,packet:n.get(e.id)??null,displayNotes:[]}))),a=Ye(r.map(e=>e.packet===null?`unverifiable`:e.packet.verdict)),o=Je(a);return{auditId:e.auditId,createdAt:e.createdAt,originalText:e.originalText,headline:{label:o,counts:a},rows:r,consistencyNotes:i}}var nt=`https://api.github.com/repos`,rt={kind:`relative`,value:.05},it=class{domain=`repo`;#e;constructor(e=null){this.#e=e}async verify(e,t){let{cache:n,signal:r}=t,i=at(e);if(i.kind===`missing`)return this._unverifiablePacket(e,`missing_repo_ref`,z());if(i.kind===`ambiguous`)return this._ambiguousPacket(e,i.candidates,z());let a=i.ref,o=B(e.entities.claimType)??`stars`;if(o===`star_history`)return this._noStarHistoryPacket(e,z());let s=`${nt}/${a}`,c,l,u;try{let e=await this._fetchWithToken(s,n,r);c=e.body,l=e.fetchedAt,u=e.fromCache}catch(t){return t instanceof F?this._errorPacket(e,`rate_limited`,s,z()):t instanceof I&&t.status===404?this._handle404(e,o,s,z()):this._errorPacket(e,`http_error`,s,z())}let d;try{if(d=JSON.parse(c),typeof d.id!=`number`)return this._errorPacket(e,`parse_error`,s,l)}catch{return this._errorPacket(e,`parse_error`,s,l)}let f=await R(c),p={source:`GitHub REST API`,requestUrl:s,fetchedAt:l,rawExcerpt:c.slice(0,2048),rawSha256:f,fromCache:u};switch(o){case`existence`:return this._verifyExistence(e,d,p);case`stars`:return this._verifyCount(e,`stars`,d.stargazers_count,d.full_name,l,p);case`forks`:return this._verifyCount(e,`forks`,d.forks_count,d.full_name,l,p);case`created`:return this._verifyCreated(e,d,p);case`language`:return this._verifyLanguage(e,d,p);case`archived`:return this._verifyArchived(e,d,p);default:return this._verifyCount(e,`stars`,d.stargazers_count,d.full_name,l,p)}}_verifyExistence(e,t,n){return{subClaimId:e.id,organ:`repo`,verdict:`supported`,reason:null,claimedValue:1,observedValue:1,unit:`exists`,tolerance:{kind:`absolute`,value:0,unit:`exists`},notes:[],provenance:n}}_verifyCount(e,t,n,r,i,a){let o=e.statedValue;if(o===null)return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`missing_operands`,claimedValue:null,observedValue:n,unit:t,tolerance:null,notes:[],provenance:{...a,rawExcerpt:a.rawExcerpt+`\nObserved ${t}: ${n} (as of ${i}, repo: ${r})`}};let{verdict:s}=P(o,n,rt);return{subClaimId:e.id,organ:`repo`,verdict:s,reason:null,claimedValue:o,observedValue:n,unit:t,tolerance:rt,notes:[],provenance:{...a,rawExcerpt:a.rawExcerpt+`\nObserved ${t}: ${n} (current as of ${i}, repo: ${r})`}}}_verifyCreated(e,t,n){let r=e.dateExpr??B(e.entities.createdDate),i=t.created_at.slice(0,10);if(r==null)return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`unknown_date`,claimedValue:null,observedValue:null,unit:`date`,tolerance:null,notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nObserved created_at: ${t.created_at} (day precision: ${i})`}};let a=st(r);if(a===null)return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`unknown_date`,claimedValue:null,observedValue:null,unit:`date`,tolerance:null,notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nCould not resolve claimed date: "${r}". Observed created_at: ${t.created_at}`}};let o=a===i;return{subClaimId:e.id,organ:`repo`,verdict:o?`supported`:`contradicted`,reason:null,claimedValue:1,observedValue:+!!o,unit:`day match`,tolerance:{kind:`absolute`,value:0,unit:`day match`},notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nClaimed created: ${a}; Observed created_at: ${i}`}}}_verifyLanguage(e,t,n){if(t.language===null)return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`no_language_data`,claimedValue:null,observedValue:null,unit:`language`,tolerance:null,notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`
GitHub API returned null for language field (no detectable language).`}};let r=B(e.entities.language)??(typeof e.entities.expectedValue==`string`?e.entities.expectedValue:void 0);if(r===void 0)return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`missing_operands`,claimedValue:null,observedValue:null,unit:`language`,tolerance:null,notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nObserved language: ${t.language}`}};let i=r.toLowerCase()===t.language.toLowerCase();return{subClaimId:e.id,organ:`repo`,verdict:i?`supported`:`contradicted`,reason:null,claimedValue:1,observedValue:+!!i,unit:`language match`,tolerance:{kind:`absolute`,value:0,unit:`language match`},notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nClaimed language: ${r}; Observed language: ${t.language}`}}}_verifyArchived(e,t,n){let r=ct(e.entities.archived)??(e.statedValue===null?void 0:e.statedValue!==0);if(r===void 0)return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`missing_operands`,claimedValue:null,observedValue:+!!t.archived,unit:`archived`,tolerance:null,notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nObserved archived: ${t.archived}`}};let i=r===t.archived;return{subClaimId:e.id,organ:`repo`,verdict:i?`supported`:`contradicted`,reason:null,claimedValue:+!!r,observedValue:+!!t.archived,unit:`archived match`,tolerance:{kind:`absolute`,value:0,unit:`archived match`},notes:[],provenance:{...n,rawExcerpt:n.rawExcerpt+`\nClaimed archived: ${r}; Observed archived: ${t.archived}`}}}_handle404(e,t,n,r){return t===`existence`?{subClaimId:e.id,organ:`repo`,verdict:`contradicted`,reason:null,claimedValue:1,observedValue:0,unit:`exists`,tolerance:{kind:`absolute`,value:0,unit:`exists`},notes:[],provenance:{source:`GitHub REST API`,requestUrl:n,fetchedAt:r,rawExcerpt:`GitHub returned 404. The repository is not publicly retrievable. A private repository also returns 404; this does not prove the repository does not exist.`,rawSha256:null,rawSha256NullReason:`404 response — no repository body to hash`}}:{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`repo_not_found`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`GitHub REST API`,requestUrl:n,fetchedAt:r,rawExcerpt:`GitHub returned 404. The repository is not publicly retrievable. A private repository also returns 404; this does not prove the repository does not exist. No data can be fetched about a non-public repository.`,rawSha256:null,rawSha256NullReason:`404 response — no repository body to hash`}}}_noStarHistoryPacket(e,t){return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`no_star_history`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`GitHub REST API`,requestUrl:`boltseam://repo/unverifiable/no_star_history`,fetchedAt:t,rawExcerpt:`The GitHub REST API does not expose a history of star counts. Only the current stargazers_count is available. A claim about how many stars accumulated within a specific window cannot be settled from this source.`,rawSha256:null,rawSha256NullReason:`no fetch attempted — the GitHub API has no star-history endpoint`}}}_unverifiablePacket(e,t,n){return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`GitHub REST API`,requestUrl:`boltseam://repo/unverifiable/${t}`,fetchedAt:n,rawExcerpt:``,rawSha256:null,rawSha256NullReason:`no fetch attempted — verdict is ${t}`}}}_ambiguousPacket(e,t,n){return{subClaimId:e.id,organ:`repo`,verdict:`unverifiable`,reason:`ambiguous_repo_ref`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`GitHub REST API`,requestUrl:`boltseam://repo/unverifiable/ambiguous_repo_ref`,fetchedAt:n,rawExcerpt:`Ambiguous repository reference. Candidates: ${t.join(`, `)}`,rawSha256:null,rawSha256NullReason:`no fetch attempted — multiple candidates; refusing to guess (Req 1.3)`}}}_errorPacket(e,t,n,r){return{subClaimId:e.id,organ:`repo`,verdict:`source_error`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`GitHub REST API`,requestUrl:n,fetchedAt:r,rawExcerpt:``,rawSha256:null,rawSha256NullReason:`fetch failed with reason: ${t}`}}}async _fetchWithToken(e,t,n){if(t.isRateLimited(e))throw new F(e);let r=t.get(e);if(r!==void 0)return{body:r.body,fetchedAt:r.fetchedAt,fromCache:!0};let i={Accept:`application/vnd.github+json`,"X-GitHub-Api-Version":`2022-11-28`};this.#e!==null&&(i.Authorization=`Bearer ${this.#e}`);let a;for(let r=0;r<=1;r++){if(r>0&&await new Promise(e=>setTimeout(e,500)),n.aborted)throw Error(`aborted`);try{let r=await fetch(e,{signal:n,headers:i});if(r.status===429)throw t.latchRateLimit(e),new F(e);if(r.status===403)throw r.headers.get(`X-RateLimit-Remaining`)===`0`?(t.latchRateLimit(e),new F(e)):new I(403,e);if(!r.ok)throw new I(r.status,e);let a=await r.text(),o=new Date().toISOString().replace(/\.\d+Z$/,`Z`);return t.set(e,{url:e,body:a,fetchedAt:o,status:r.status}),{body:a,fetchedAt:o,fromCache:!1}}catch(e){if(e instanceof F||e instanceof I)throw e;a=e}}throw a}};function z(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}function at(e){let t=B(e.entities.repo);if(t!==void 0)return ot(t)?{kind:`ok`,ref:t}:{kind:`missing`};let n=B(e.entities.owner),r=B(e.entities.repoName);if(n!==void 0&&r!==void 0)return{kind:`ok`,ref:`${n}/${r}`};let i=e.entities.candidates;if(Array.isArray(i)){let e=i.filter(e=>typeof e==`string`);if(e.length>1)return{kind:`ambiguous`,candidates:e};if(e.length===1&&ot(e[0]))return{kind:`ok`,ref:e[0]}}return{kind:`missing`}}function ot(e){return/^[A-Za-z0-9_.\-]+\/[A-Za-z0-9_.\-]+$/.test(e)}function st(e){let t=e.trim();if(/^\d{4}-\d{2}-\d{2}$/.test(t))return t;let n=t.match(/^(\d{4}-\d{2}-\d{2})/);return n?n[1]:null}function B(e){if(typeof e==`string`&&e.length>0)return e}function ct(e){if(typeof e==`boolean`)return e;if(typeof e==`string`){if(e.toLowerCase()===`true`)return!0;if(e.toLowerCase()===`false`)return!1}if(typeof e==`number`)return e!==0}var lt={kind:`relative`,value:.005},ut=.01,dt={BTC:{krakenPair:`XBTUSD`,binanceSymbol:`BTCUSDT`},ETH:{krakenPair:`ETHUSD`,binanceSymbol:`ETHUSDT`},SOL:{krakenPair:`SOLUSD`,binanceSymbol:`SOLUSDT`},XRP:{krakenPair:`XRPUSD`,binanceSymbol:`XRPUSDT`},LTC:{krakenPair:`LTCUSD`,binanceSymbol:`LTCUSDT`},DOGE:{krakenPair:`DOGEUSD`,binanceSymbol:`DOGEUSDT`},ADA:{krakenPair:`ADAUSD`,binanceSymbol:`ADAUSDT`},DOT:{krakenPair:`DOTUSD`,binanceSymbol:`DOTUSDT`},LINK:{krakenPair:`LINKUSD`,binanceSymbol:`LINKUSDT`},MATIC:{krakenPair:`MATICUSD`,binanceSymbol:`MATICUSDT`},AVAX:{krakenPair:`AVAXUSD`,binanceSymbol:`AVAXUSDT`},UNI:{krakenPair:`UNIUSD`,binanceSymbol:`UNIUSDT`}};function V(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}function H(e){return Math.floor(new Date(e+`T00:00:00Z`).getTime()/1e3)}function ft(e,t){return e>t.slice(0,10)}function pt(e){return e.slice(0,2048)}var mt=class{domain=`price`;async verify(e,t){let{cache:n,signal:r,anchorDate:i}=t,a=typeof e.entities.symbol==`string`?e.entities.symbol.toUpperCase():null;if(a===null||!(a in dt))return this._unverifiablePacket(e,`unknown_symbol`,V());let o=dt[a],s=ht(e.dateExpr,i);if(s===null)return this._unverifiablePacket(e,`unknown_date`,V());if(ft(s,i))return this._unverifiablePacket(e,`future_date`,V());let c=H(s),l=`https://api.kraken.com/0/public/OHLC?pair=${o.krakenPair}&interval=1440&since=${c}`,u;try{u=await L(l,n,r)}catch(t){return t instanceof F?this._errorPacket(e,o.krakenPair,`rate_limited`,l,V()):this._errorPacket(e,o.krakenPair,`http_error`,l,V())}let d;try{d=JSON.parse(u.body)}catch{return this._errorPacket(e,o.krakenPair,`parse_error`,l,u.fetchedAt)}if(d.error.length>0||d.result===void 0)return this._errorPacket(e,o.krakenPair,`http_error`,l,u.fetchedAt);let f=Object.keys(d.result).filter(e=>e!==`last`);if(f.length===0)return this._unverifiablePacket(e,`unknown_symbol`,u.fetchedAt);let p=d.result[f[0]];if(!Array.isArray(p)||p.length===0)return this._unverifiablePacket(e,`pre_listing_date`,u.fetchedAt);let m=_t(p,s);if(m===null)return this._unverifiablePacket(e,`pre_listing_date`,u.fetchedAt);let[h,g,_,v,y]=m,b=parseFloat(y),x=parseFloat(_),S=parseFloat(v);if(isNaN(b)||isNaN(x)||isNaN(S))return this._errorPacket(e,o.krakenPair,`parse_error`,l,u.fetchedAt);let C=e.statedValue;if(C===null)return this._unverifiablePacket(e,`unknown_symbol`,u.fetchedAt);let{verdict:w}=P(C,b,lt,[S,x]),T=[];try{let e=await this._fetchBinanceClose(o.binanceSymbol,s,n,r);e!==null&&Math.abs(b-e)/b>ut&&T.push(`source_disagreement`)}catch{}let E=await R(u.body);return{subClaimId:e.id,organ:`market`,verdict:w,reason:null,claimedValue:C,observedValue:b,unit:e.unit??`USD`,tolerance:lt,notes:T,provenance:{source:`Kraken public API`,requestUrl:l,fetchedAt:u.fetchedAt,rawExcerpt:pt(u.body),rawSha256:E,fromCache:u.fromCache,...(u.fromCache,{})}}}async _fetchBinanceClose(e,t,n,r){let i=H(t)*1e3,a=await L(`https://api.binance.com/api/v3/klines?symbol=${e}&interval=1d&startTime=${i}&endTime=${i+864e5-1}&limit=1`,n,r),o=JSON.parse(a.body);if(!Array.isArray(o)||o.length===0)return null;let s=o[0][4],c=parseFloat(s);return isNaN(c)?null:c}_unverifiablePacket(e,t,n){return{subClaimId:e.id,organ:`market`,verdict:`unverifiable`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`Kraken public API`,requestUrl:`boltseam://market/unverifiable/${t}`,fetchedAt:n,rawExcerpt:``,rawSha256:null,rawSha256NullReason:`no fetch attempted — verdict is ${t}`}}}_errorPacket(e,t,n,r,i){return{subClaimId:e.id,organ:`market`,verdict:`source_error`,reason:n,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`Kraken public API`,requestUrl:r,fetchedAt:i,rawExcerpt:``,rawSha256:null,rawSha256NullReason:`fetch failed with reason: ${n}`}}}};function ht(e,t){if(e===null)return null;let n=e.trim();if(/^\d{4}-\d{2}-\d{2}$/.test(n))return n;let r=n.match(/^(\d{4}-\d{2}-\d{2})/);if(r)return r[1];let i=n.match(/^(last|this|that)\s+weekend$/i);if(i)return gt(i[1].toLowerCase(),t);let a=n.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+(.+)$/i);a&&(n=a[2]);let o=n.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i);if(o){let e={jan:`01`,feb:`02`,mar:`03`,apr:`04`,may:`05`,jun:`06`,jul:`07`,aug:`08`,sep:`09`,oct:`10`,nov:`11`,dec:`12`}[o[1].toLowerCase().slice(0,3)],n=o[2].padStart(2,`0`);return`${o[3]??t.slice(0,4)}-${e}-${n}`}return null}function gt(e,t){let n=new Date(t.slice(0,10)+`T00:00:00Z`),r=n.getUTCDay();if(e===`last`||e===`that`){if(r===6)return n.toISOString().slice(0,10);if(r===0)return new Date(n.getTime()-864e5).toISOString().slice(0,10);{let e=r+1;return new Date(n.getTime()-e*864e5).toISOString().slice(0,10)}}if(r===6)return n.toISOString().slice(0,10);if(r===0)return new Date(n.getTime()-864e5).toISOString().slice(0,10);{let e=6-r;return new Date(n.getTime()+e*864e5).toISOString().slice(0,10)}}function _t(e,t){let n=H(t),r=n+86400;for(let t of e){let e=t[0];if(e>=n&&e<r)return t}return null}var vt={kind:`relative`,value:.01},yt=`https://api.frankfurter.dev/v1`,bt=`https://open.er-api.com/v6/latest`,xt=class{domain=`fx`;async verify(e,t){let{cache:n,signal:r,anchorDate:i}=t,a=Ct(e.entities.amount)??e.statedValue,o=wt(e.entities.fromCurrency)?.toUpperCase(),s=wt(e.entities.toCurrency)?.toUpperCase();if(a===null||o===void 0||s===void 0)return this._unverifiablePacket(e,`missing_operands`);let c=Tt(e.dateExpr,i);if(c===null)return this._unverifiablePacket(e,`unknown_date`);if(St(c,i))return this._unverifiablePacket(e,`future_date`);let l=`${yt}/${c}?from=${o}&to=${s}`,u=null,d=`Frankfurter (central-bank reference rate)`,f=l,p=``,m=U(),h=!1;try{let e=await L(l,n,r),t=JSON.parse(e.body);typeof t.rates==`object`&&t.rates!==null&&typeof t.rates[s]==`number`&&(u=t.rates[s],p=e.body,m=e.fetchedAt,h=e.fromCache)}catch(t){if(t instanceof F)return this._errorPacket(e,`rate_limited`,l,U())}if(u===null){let t=`${bt}/${o}`;try{let e=await L(t,n,r),i=JSON.parse(e.body);i.result===`success`&&typeof i.rates==`object`&&i.rates!==null&&typeof i.rates[s]==`number`&&(u=i.rates[s],d=`open.er-api.com (latest rate — not historical; fallback used)`,f=t,p=e.body,m=e.fetchedAt,h=e.fromCache)}catch(n){return n instanceof F?this._errorPacket(e,`rate_limited`,t,U()):this._errorPacket(e,`http_error`,t,U())}}if(u===null)return this._errorPacket(e,`http_error`,f,m);let g=a*u,_=e.statedValue;if(_===null)return this._unverifiablePacket(e,`missing_operands`);let{verdict:v}=P(_,g,vt),y=[];e.statedValue!==null&&a!==null&&Math.abs(a-e.statedValue)/Math.max(Math.abs(e.statedValue),1)>vt.value&&y.push(`quantity_mismatch`);let b=await R(p);return{subClaimId:e.id,organ:`fx`,verdict:v,reason:null,claimedValue:_,observedValue:g,unit:s,tolerance:vt,notes:y,provenance:{source:d,requestUrl:f,fetchedAt:m,rawExcerpt:p.slice(0,2048),rawSha256:b,fromCache:h}}}_unverifiablePacket(e,t){return{subClaimId:e.id,organ:`fx`,verdict:`unverifiable`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`Frankfurter (central-bank reference rate)`,requestUrl:`boltseam://fx/unverifiable/${t}`,fetchedAt:U(),rawExcerpt:``,rawSha256:null,rawSha256NullReason:`no fetch attempted — verdict is ${t}`}}}_errorPacket(e,t,n,r){return{subClaimId:e.id,organ:`fx`,verdict:`source_error`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`Frankfurter (central-bank reference rate)`,requestUrl:n,fetchedAt:r,rawExcerpt:``,rawSha256:null,rawSha256NullReason:`fetch failed with reason: ${t}`}}}};function U(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}function St(e,t){return e>t.slice(0,10)}function Ct(e){if(typeof e==`number`)return e;if(typeof e==`string`){let t=parseFloat(e.replace(/,/g,``));return isNaN(t)?null:t}return null}function wt(e){if(typeof e==`string`&&e.length>0)return e}function Tt(e,t){if(e===null)return t.slice(0,10);let n=e.trim();if(/^\d{4}-\d{2}-\d{2}$/.test(n))return n;let r=n.match(/^(\d{4}-\d{2}-\d{2})/);if(r)return r[1];let i=n.match(/^(last|this|that)\s+weekend$/i);if(i)return Et(i[1].toLowerCase(),t);let a=n.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+(.+)$/i);a&&(n=a[2]);let o=n.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i);if(o){let e={jan:`01`,feb:`02`,mar:`03`,apr:`04`,may:`05`,jun:`06`,jul:`07`,aug:`08`,sep:`09`,oct:`10`,nov:`11`,dec:`12`}[o[1].toLowerCase().slice(0,3)],n=o[2].padStart(2,`0`);return`${o[3]??t.slice(0,4)}-${e}-${n}`}return null}function Et(e,t){let n=new Date(t.slice(0,10)+`T00:00:00Z`),r=n.getUTCDay();if(e===`last`||e===`that`){if(r===6)return n.toISOString().slice(0,10);if(r===0)return new Date(n.getTime()-864e5).toISOString().slice(0,10);{let e=r+1;return new Date(n.getTime()-e*864e5).toISOString().slice(0,10)}}if(r===6)return n.toISOString().slice(0,10);if(r===0)return new Date(n.getTime()-864e5).toISOString().slice(0,10);{let e=6-r;return new Date(n.getTime()+e*864e5).toISOString().slice(0,10)}}var Dt=`https://date.nager.at/api/v3/PublicHolidays`,Ot=[`Sunday`,`Monday`,`Tuesday`,`Wednesday`,`Thursday`,`Friday`,`Saturday`],kt=class{domain=`date`;async verify(e,t){let{cache:n,signal:r,anchorDate:i}=t;switch(q(e.entities.claimType)??`date_exists`){case`weekday_check`:return this._verifyWeekday(e,i);case`duration`:return this._verifyDuration(e,i);case`business_days`:return this._verifyBusinessDays(e,i,n,r);default:return this._verifyDateExists(e,i)}}_verifyWeekday(e,t){let n=K(e.dateExpr,t);if(n===null)return G(e,`unknown_date`,`date expression could not be resolved`);if(!Ft(n))return G(e,`unknown_date`,`invalid date: ${n}`);let r=q(e.entities.weekday);if(r===void 0)return G(e,`unknown_date`,`no weekday entity in sub-claim`);let i=It(n),a=`Resolved "${e.dateExpr??``}" → ${n} (${i})`,o=i.toLowerCase()===r.toLowerCase(),s=[a,`Claimed weekday: ${r}`,`Actual weekday: ${i}`,o?`Match: ✓`:`Match: ✗`].join(`
`);return{subClaimId:e.id,organ:`calendar`,verdict:o?`supported`:`contradicted`,reason:null,claimedValue:1,observedValue:+!!o,unit:`weekday match`,tolerance:{kind:`absolute`,value:0,unit:`weekday match`},notes:[],provenance:W(s)}}_verifyDuration(e,t){let n=q(e.entities.startDate)??K(e.dateExpr,t),r=q(e.entities.endDate);if(n===null||r===void 0)return G(e,`unknown_date`,`need both startDate and endDate for duration check`);let i=Bt(e.entities.duration)??e.statedValue,a=q(e.entities.durationUnit)??`days`;if(i===null)return G(e,`missing_operands`,`no duration value in sub-claim`);let o=Date.UTC(...Lt(n)),s=Date.UTC(...Lt(r)),c=Math.abs(s-o),l,u,d={kind:`relative`,value:.01};switch(a){case`hours`:l=c/36e5,u=`hours`;break;case`weeks`:l=c/6048e5,u=`weeks`;break;case`months`:l=c/2592e6,u=`months`;break;default:l=c/864e5,u=`days`}let{verdict:f}=P(i,l,d),p=[`Start: ${n}`,`End: ${r}`,`Difference: ${c} ms = ${l.toFixed(2)} ${u}`,`Claimed: ${i} ${u}`].join(`
`);return{subClaimId:e.id,organ:`calendar`,verdict:f,reason:null,claimedValue:i,observedValue:parseFloat(l.toFixed(4)),unit:u,tolerance:d,notes:[],provenance:W(p)}}async _verifyBusinessDays(e,t,n,r){let i=q(e.entities.startDate)??K(e.dateExpr,t),a=q(e.entities.endDate);if(i===null||a===void 0)return G(e,`unknown_date`,`need startDate and endDate for business-day check`);let o=Bt(e.entities.businessDays)??e.statedValue;if(o===null)return G(e,`missing_operands`,`no businessDays value in sub-claim`);let s=q(e.entities.country),c=[],l=new Set,u=``,d=At(),f=``,p=!1,m=null,h;if(s!==void 0){let e=Rt(i,a),t=[],o=[];for(let i of e){f=`${Dt}/${i}/${s}`;try{let e=await L(f,n,r),i=JSON.parse(e.body);if(Array.isArray(i))for(let e of i)t.push(e.date.slice(0,10));o.push(e.body),d=e.fetchedAt,p=e.fromCache}catch(e){e instanceof F&&c.push(`weekend_only_arithmetic`),c.push(`weekend_only_arithmetic`)}}o.length>0?(u=o.join(`
`),m=await R(u)):(m=null,h=`Nager.Date fetch failed; weekend-only arithmetic used`),l=new Set(t)}else c.push(`weekend_only_arithmetic`),m=null,h=`no country provided; weekend-only arithmetic used`;let g=zt(i,a,l),_={kind:`absolute`,value:1,unit:`days`},{verdict:v}=P(o,g,_),y=Array.from(l).filter(e=>e>=i&&e<=a).sort().join(`, `),b=[`Start: ${i}`,`End: ${a}`,s===void 0?`No country (weekend-only)`:`Country: ${s}`,y?`Holidays in window: ${y}`:`No holidays in window`,`Observed business days: ${g}`,`Claimed business days: ${o}`].join(`
`),x=Array.from(new Set(c));return f===``?{subClaimId:e.id,organ:`calendar`,verdict:v,reason:null,claimedValue:o,observedValue:g,unit:`business days`,tolerance:_,notes:x,provenance:W(b,h)}:{subClaimId:e.id,organ:`calendar`,verdict:v,reason:null,claimedValue:o,observedValue:g,unit:`business days`,tolerance:_,notes:x,provenance:{source:`local arithmetic (authoritative) + Nager.Date (public holidays, supplementary)`,requestUrl:f,fetchedAt:d,rawExcerpt:b+(u?`\n---\n${u.slice(0,1500)}`:``),rawSha256:m,rawSha256NullReason:m===null?h:void 0,fromCache:p}}}_verifyDateExists(e,t){let n=K(e.dateExpr,t);if(n===null)return G(e,`unknown_date`,`cannot resolve date: ${e.dateExpr??`(null)`}`);if(e.dateExpr!==null&&Nt(e.dateExpr)){let r=Pt(e.dateExpr,t);if(r!==null&&r!==n){let t=[`Ambiguous date expression: "${e.dateExpr}"`,`Reading 1: ${n}`,`Reading 2: ${r}`,`Cannot determine which reading was intended without additional context.`].join(`
`);return{subClaimId:e.id,organ:`calendar`,verdict:`partially_supported`,reason:null,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[`ambiguous_anchor`],provenance:W(t)}}}if(!Ft(n))return G(e,`unknown_date`,`invalid calendar date: ${n}`);let r=[`Resolved "${e.dateExpr??`(null)`}" → ${n}`,`Date exists: ${n}`].join(`
`);return{subClaimId:e.id,organ:`calendar`,verdict:`supported`,reason:null,claimedValue:1,observedValue:1,unit:`date exists`,tolerance:{kind:`absolute`,value:0,unit:`date exists`},notes:[],provenance:W(r)}}};function W(e,t){return{source:`local arithmetic`,requestUrl:`boltseam://calendar/local`,fetchedAt:At(),rawExcerpt:e,rawSha256:null,rawSha256NullReason:t??`local recomputation — no network response to hash`}}function G(e,t,n){return{subClaimId:e.id,organ:`calendar`,verdict:`unverifiable`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:W(n)}}function At(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}function K(e,t){if(e===null)return t.slice(0,10);let n=e.trim();if(/^\d{4}-\d{2}-\d{2}$/.test(n))return n;let r=n.match(/^(\d{4}-\d{2}-\d{2})/);if(r)return r[1];let i=n.match(/^(last|this|that)\s+weekend$/i);if(i)return jt(i[1].toLowerCase(),t);let a=n.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+(.+)$/i);a&&(n=a[2]);let o=n.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i);if(o){let e={jan:`01`,feb:`02`,mar:`03`,apr:`04`,may:`05`,jun:`06`,jul:`07`,aug:`08`,sep:`09`,oct:`10`,nov:`11`,dec:`12`}[o[1].toLowerCase().slice(0,3)],n=o[2].padStart(2,`0`);return`${o[3]??t.slice(0,4)}-${e}-${n}`}let s=n.match(/^(last|this|next)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/i);if(s){let e=s[1].toLowerCase(),n=Ot.findIndex(e=>e.toLowerCase()===s[2].toLowerCase());if(n!==-1)return Mt(e,n,t)}let c=n.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);return c?`${c[3]?c[3].length===2?`20`+c[3]:c[3]:t.slice(0,4)}-${c[1].padStart(2,`0`)}-${c[2].padStart(2,`0`)}`:null}function jt(e,t){let n=new Date(t.slice(0,10)+`T00:00:00Z`),r=n.getUTCDay();if(e===`last`||e===`that`){if(r===6)return n.toISOString().slice(0,10);if(r===0)return new Date(n.getTime()-864e5).toISOString().slice(0,10);{let e=r+1;return new Date(n.getTime()-e*864e5).toISOString().slice(0,10)}}if(r===6)return n.toISOString().slice(0,10);if(r===0)return new Date(n.getTime()-864e5).toISOString().slice(0,10);{let e=6-r;return new Date(n.getTime()+e*864e5).toISOString().slice(0,10)}}function Mt(e,t,n){let r=new Date(n.slice(0,10)+`T00:00:00Z`),i=r.getUTCDay(),a;return e===`last`?(a=t-i,a>=0&&(a-=7)):e===`next`?(a=t-i,a<=0&&(a+=7)):a=t-i,new Date(r.getTime()+a*864e5).toISOString().slice(0,10)}function Nt(e){let t=e.trim().match(/^(\d{1,2})\/(\d{1,2})$/);if(!t)return!1;let n=parseInt(t[1],10),r=parseInt(t[2],10);return n>=1&&n<=12&&r>=1&&r<=12&&n!==r}function Pt(e,t){let n=e.trim().match(/^(\d{1,2})\/(\d{1,2})$/);if(!n)return null;let r=t.slice(0,4),i=n[1].padStart(2,`0`);return`${r}-${n[2].padStart(2,`0`)}-${i}`}function Ft(e){if(!/^\d{4}-\d{2}-\d{2}$/.test(e))return!1;let t=new Date(e+`T00:00:00Z`);return!isNaN(t.getTime())&&t.toISOString().slice(0,10)===e}function It(e){return Ot[new Date(e+`T00:00:00Z`).getUTCDay()]}function Lt(e){let[t,n,r]=e.split(`-`).map(Number);return[t,(n??1)-1,r??1]}function Rt(e,t){let n=parseInt(e.slice(0,4),10),r=parseInt(t.slice(0,4),10),i=[];for(let e=n;e<=r;e++)i.push(e);return i}function zt(e,t,n){let r=0,i=new Date(e+`T00:00:00Z`),a=new Date(t+`T00:00:00Z`),o=new Date(i);for(;o<=a;){let e=o.getUTCDay(),t=o.toISOString().slice(0,10);e!==0&&e!==6&&!n.has(t)&&r++,o.setUTCDate(o.getUTCDate()+1)}return r}function q(e){if(typeof e==`string`&&e.length>0)return e}function Bt(e){if(typeof e==`number`)return e;if(typeof e==`string`){let t=parseFloat(e.replace(/,/g,``));return isNaN(t)?null:t}return null}var Vt=`https://geocoding-api.open-meteo.com/v1/search`,Ht=`https://archive-api.open-meteo.com/v1/archive`,Ut=`1940-01-01`,J={kind:`absolute`,value:1,unit:`°C`},Wt=class{domain=`weather`;async verify(e,t){let{cache:n,signal:r,anchorDate:i}=t,a=qt(e);if(a===null)return this._unverifiablePacket(e,`place_not_found`,Z(),`boltseam://sky/unverifiable/no_place_entity`,`No place name found in sub-claim entities (city, place, or location).`,`no fetch attempted — no place entity`);let o=Qt(e,i);if(o===null)return this._unverifiablePacket(e,`unknown_date`,Z(),`boltseam://sky/unverifiable/unknown_date`,`Could not resolve dateExpr "${e.dateExpr??`(none)`}" to a concrete date range.`,`no fetch attempted — unresolvable dateExpr`);let{startDate:s,endDate:c}=o,l=i.slice(0,10);if(s<Ut)return this._unverifiablePacket(e,`date_out_of_range`,Z(),`boltseam://sky/unverifiable/date_out_of_range`,`Requested start date ${s} is before the archive's earliest available date (${Ut}).`,`no fetch attempted — date before archive start`);if(c>l)return this._unverifiablePacket(e,`data_not_yet_available`,Z(),`boltseam://sky/unverifiable/data_not_yet_available`,`Requested end date ${c} is in the future (anchor date: ${l}). The archive covers past dates only.`,`no fetch attempted — future date`);let u=Jt(e),d=Gt(a),f,p,m;try{let e=await L(d,n,r);f=e.body,p=e.fetchedAt,m=e.fromCache}catch(t){return this._sourceErrorPacket(e,an(t),d,Z(),`Geocoding API fetch failed.`,`geocoding fetch failed — no hash available`)}let h;try{h=JSON.parse(f)}catch{return this._sourceErrorPacket(e,`parse_error`,d,Z(),`Geocoding API returned unparseable JSON.`,`parse error — no hash available`)}let g=await R(f),_={source:`Open-Meteo Geocoding API`,requestUrl:d,fetchedAt:p,rawExcerpt:f.slice(0,2048),rawSha256:g,fromCache:m,fixture:void 0},v=h.results??[];if(v.length===0)return{subClaimId:e.id,organ:`sky`,verdict:`unverifiable`,reason:`place_not_found`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{..._,rawExcerpt:_.rawExcerpt+`\nGeocoding API returned no results for place: "${a}".`}};if(v.length>1&&nn(v)){let t=v.map(rn);return{subClaimId:e.id,organ:`sky`,verdict:`partially_supported`,reason:`ambiguous_place`,claimedValue:e.statedValue??0,observedValue:0,unit:e.unit??`mm`,tolerance:{kind:`absolute`,value:0,unit:e.unit??`mm`},notes:[],provenance:{..._,rawExcerpt:_.rawExcerpt+`\nAmbiguous place "${a}". Multiple candidates:\n`+t.map((e,t)=>`  ${t+1}. ${e}`).join(`
`)+`
The claim cannot be settled without specifying which place was meant.`}}}let y={displayName:rn(v[0]),latitude:v[0].latitude,longitude:v[0].longitude},b=Kt(y.latitude,y.longitude,s,c),x,S,C;try{let e=await L(b,n,r);x=e.body,S=e.fetchedAt,C=e.fromCache}catch(t){return this._sourceErrorPacket(e,an(t),b,Z(),`Archive API fetch failed for ${y.displayName} (${s} – ${c}).`,`archive fetch failed — no hash available`)}let w;try{w=JSON.parse(x)}catch{return this._sourceErrorPacket(e,`parse_error`,b,Z(),`Archive API returned unparseable JSON.`,`parse error — no hash available`)}if(w.error===!0)return this._sourceErrorPacket(e,`http_error`,b,Z(),`Archive API returned an error: ${w.reason??`unknown`}`,`API error — no hash available`);let T=await R(x),E={source:`Open-Meteo Archive API`,requestUrl:b,fetchedAt:S,rawExcerpt:x.slice(0,2048),rawSha256:T,fromCache:C,fixture:void 0},D=w.daily;if(D===void 0||D.time.length===0)return{subClaimId:e.id,organ:`sky`,verdict:`unverifiable`,reason:`data_not_yet_available`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:X(_,E,`Place: ${y.displayName} (lat=${y.latitude}, lon=${y.longitude})\nRequested: ${s} – ${c}\nArchive returned no data for the requested date range.`)};let ee=new Set(D.time),te=tn(s,c).filter(e=>!ee.has(e));if(te.length>0)return{subClaimId:e.id,organ:`sky`,verdict:`unverifiable`,reason:`data_not_yet_available`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:X(_,E,`Place: ${y.displayName} (lat=${y.latitude}, lon=${y.longitude})\nRequested: ${s} – ${c}\nMissing dates (not yet in archive): ${te.join(`, `)}`)};let ne=D.time.map((e,t)=>({date:e,precipitation:D.precipitation_sum[t]??null,tempMax:D.temperature_2m_max[t]??null,tempMin:D.temperature_2m_min[t]??null,tempMean:D.temperature_2m_mean[t]??null})),O=`Place: ${y.displayName} (lat=${y.latitude}, lon=${y.longitude})\nDate range: ${s} – ${c} (timezone: GMT/UTC calendar days)\nFetch method: direct browser (no proxy; both Open-Meteo APIs allow CORS)
`;return Yt(e)===`temperature`?this._verifyTemperature(e,ne,u,O,_,E):this._verifyRain(e,ne,u,O,_,E)}_verifyRain(e,t,n,r,i,a){let o=t.filter(e=>e.precipitation!==null&&e.precipitation>0),s=t.filter(e=>e.precipitation!==null&&e.precipitation<=0),c=Xt(e),l=r+`Rain rule: precipitation_sum > 0 mm → rain day; = 0 mm → dry day (Req 2.2)\nDaily precipitation values:\n${t.map(e=>`  ${e.date}: precipitation = ${e.precipitation??`null`} mm`+(e.precipitation!==null&&e.precipitation>0?` ← rain day`:` (dry)`)).join(`
`)}\n`,u={kind:`absolute`,value:0,unit:`mm`};if(n){let t=o.reduce((e,t)=>e+(t.precipitation??0),0);return{subClaimId:e.id,organ:`sky`,verdict:`partially_supported`,reason:`hourly_not_available`,claimedValue:e.statedValue??0,observedValue:t,unit:`mm`,tolerance:u,notes:[],provenance:X(i,a,l+`Hour-precision requested but only daily aggregates are available. Verdict capped at partially_supported (Req 4.1).`)}}if(c){if(o.length>0){let t=o.map(e=>`${e.date} (${e.precipitation} mm)`).join(`, `),n=o.reduce((e,t)=>e+(t.precipitation??0),0);return{subClaimId:e.id,organ:`sky`,verdict:`contradicted`,reason:null,claimedValue:0,observedValue:n,unit:`mm`,tolerance:u,notes:[],provenance:X(i,a,l+`Claim: no rain over the range. Wet days found: ${t}. Verdict: contradicted.`)}}return{subClaimId:e.id,organ:`sky`,verdict:`supported`,reason:null,claimedValue:0,observedValue:0,unit:`mm`,tolerance:u,notes:[],provenance:X(i,a,l+`Claim: no rain over the range. All ${s.length} day(s) had 0 mm precipitation. Verdict: supported.`)}}let d=o.length>0;return{subClaimId:e.id,organ:`sky`,verdict:d?`supported`:`contradicted`,reason:null,claimedValue:e.statedValue??1,observedValue:d?o[0]?.precipitation??0:0,unit:`mm`,tolerance:u,notes:[],provenance:X(i,a,l+(d?`Claim: rain. Observed rain on: ${o.map(e=>e.date).join(`, `)}. Verdict: supported.`:`Claim: rain. No rain day found in the range. Verdict: contradicted.`))}}_verifyTemperature(e,t,n,r,i,a){let o=Zt(e),s=e.statedValue;if(s===null)return{subClaimId:e.id,organ:`sky`,verdict:`unverifiable`,reason:`missing_operands`,claimedValue:null,observedValue:null,unit:`°C`,tolerance:null,notes:[],provenance:X(i,a,r+`No claimed temperature value found in sub-claim (statedValue is null).`)};let c=t.map(e=>`  ${e.date}: max=${e.tempMax??`null`}°C, min=${e.tempMin??`null`}°C, mean=${e.tempMean??`null`}°C`).join(`
`),l=`Temperature aggregate used: ${o.label} (${o.reasoning})\nTolerance: 1 °C absolute (posters round temperatures)\nDaily temperature values (°C):\n${c}\n`;if(n){let n=t[0]?o.select(t[0]):null;return{subClaimId:e.id,organ:`sky`,verdict:`partially_supported`,reason:`hourly_not_available`,claimedValue:s,observedValue:n??s,unit:`°C`,tolerance:J,notes:[],provenance:X(i,a,r+l+`Hour-precision requested but only daily aggregates are available. Verdict capped at partially_supported (Req 4.1).`)}}if(t.length===1){let n=o.select(t[0]);if(n===null)return{subClaimId:e.id,organ:`sky`,verdict:`unverifiable`,reason:`data_not_yet_available`,claimedValue:s,observedValue:null,unit:`°C`,tolerance:J,notes:[],provenance:X(i,a,r+l+`Observed ${o.label} for ${t[0].date} is null in the archive.`)};let c=Math.abs(s-n),u=c<=1?`supported`:`contradicted`;return{subClaimId:e.id,organ:`sky`,verdict:u,reason:null,claimedValue:s,observedValue:n,unit:`°C`,tolerance:J,notes:[],provenance:X(i,a,r+l+`Claimed: ${s}°C; Observed ${o.label} on ${t[0].date}: ${n}°C. Difference: ${c.toFixed(1)}°C. Tolerance: 1°C. Verdict: ${u}.`)}}let u=t.map(e=>({date:e.date,observed:o.select(e)})),d=u.filter(e=>e.observed===null||Math.abs(s-e.observed)>1),f=d.length===0?`supported`:`contradicted`,p=u[0]?.observed??null;return{subClaimId:e.id,organ:`sky`,verdict:f,reason:null,claimedValue:s,observedValue:p,unit:`°C`,tolerance:J,notes:[],provenance:X(i,a,r+l+(d.length>0?`Claimed: ${s}°C; days outside 1°C tolerance: `+d.map(e=>`${e.date} (observed ${e.observed??`null`}°C)`).join(`, `)+`. Verdict: contradicted.`:`Claimed: ${s}°C; all ${u.length} day(s) within 1°C tolerance. Verdict: supported.`))}}_unverifiablePacket(e,t,n,r,i,a){return{subClaimId:e.id,organ:`sky`,verdict:`unverifiable`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`Open-Meteo (Sky Organ)`,requestUrl:r,fetchedAt:n,rawExcerpt:i,rawSha256:null,rawSha256NullReason:a}}}_sourceErrorPacket(e,t,n,r,i,a){return{subClaimId:e.id,organ:`sky`,verdict:`source_error`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`Open-Meteo (Sky Organ)`,requestUrl:n,fetchedAt:r,rawExcerpt:i,rawSha256:null,rawSha256NullReason:a}}}};function Gt(e){return`${Vt}?${new URLSearchParams({name:e,count:`5`,language:`en`,format:`json`}).toString()}`}function Kt(e,t,n,r){return`${Ht}?${new URLSearchParams({latitude:e.toString(),longitude:t.toString(),start_date:n,end_date:r,daily:`precipitation_sum,temperature_2m_max,temperature_2m_min,temperature_2m_mean`,timezone:`GMT`}).toString()}`}function qt(e){let t=e.entities.city,n=e.entities.place,r=e.entities.location,i=t??n??r;return typeof i==`string`&&i.length>0?i:null}function Jt(e){if(e.entities.hour!=null)return!0;let t=e.dateExpr??``;return/\b(at\s+\d{1,2}(:\d{2})?\s*(am|pm)?|\d{1,2}:\d{2})\b/i.test(t)}function Yt(e){let t=e.entities.claimType;if(t===`temperature`)return`temperature`;if(t===`rain`)return`rain`;let n=(e.unit??``).toLowerCase();if(n===`°c`||n===`°f`||n===`celsius`||n===`fahrenheit`)return`temperature`;let r=e.text.toLowerCase();return/temper|degree|hot|cold|warm|cool|°c|celsius/.test(r)?`temperature`:`rain`}function Xt(e){let t=e.entities.noRain;if(t===`true`||t===1)return!0;if(t===`false`||t===0)return!1;let n=e.text.toLowerCase();return/never\s+(\w+\s+)*rain(ed)?|no\s+rain(ed)?|didn.t\s+rain(ed)?|not\s+rain(ed)?|dry/.test(n)}function Zt(e){let t=e.entities.temperatureAggregate,n=e.text.toLowerCase();return t===`max`||/\b(high|reached|maximum|max)\b/.test(n)?{label:`daily maximum (temperature_2m_max)`,reasoning:`claim uses 'high/reached' wording or entities.temperatureAggregate=max`,select:e=>e.tempMax}:t===`min`||/\b(low|dropped to|minimum|min|coldest)\b/.test(n)?{label:`daily minimum (temperature_2m_min)`,reasoning:`claim uses 'low/dropped to' wording or entities.temperatureAggregate=min`,select:e=>e.tempMin}:t===`mean`||/\b(average|mean|averaged)\b/.test(n)?{label:`daily mean (temperature_2m_mean)`,reasoning:`claim uses 'average/mean' wording or entities.temperatureAggregate=mean`,select:e=>e.tempMean}:/\b(hot|heat|warm|over\s+\d+|above\s+\d+)\b/.test(n)?{label:`daily maximum (temperature_2m_max) — default for heat claim`,reasoning:`default: heat claim → maximum (Req 3.2)`,select:e=>e.tempMax}:/\b(cold|cool|chilly|under\s+\d+|below\s+\d+|freezing)\b/.test(n)?{label:`daily minimum (temperature_2m_min) — default for cold claim`,reasoning:`default: cold claim → minimum (Req 3.2)`,select:e=>e.tempMin}:{label:`daily maximum (temperature_2m_max) — default`,reasoning:`no wording cue found; defaulting to daily maximum`,select:e=>e.tempMax}}function Qt(e,t){let n=e.entities.startDate??e.entities.date,r=e.entities.endDate;if(typeof n==`string`&&/^\d{4}-\d{2}-\d{2}$/.test(n))return{startDate:n,endDate:typeof r==`string`&&/^\d{4}-\d{2}-\d{2}$/.test(r)?r:n};let i=(e.dateExpr??``).trim().toLowerCase();if(!i)return null;if(/^\d{4}-\d{2}-\d{2}$/.test(i))return{startDate:i,endDate:i};let a=i.match(/^(\d{4}-\d{2}-\d{2})\s*(?:\/|to)\s*(\d{4}-\d{2}-\d{2})$/);return a?{startDate:a[1],endDate:a[2]}:/\b(last|that)\s+weekend\b/.test(i)?$t(t):/\bthis\s+weekend\b/.test(i)?en(t):null}function $t(e){let t=new Date(e.slice(0,10)+`T00:00:00Z`),n=t.getUTCDay(),r=n===0?7:n,i=new Date(t);i.setUTCDate(i.getUTCDate()-r);let a=new Date(i);return a.setUTCDate(a.getUTCDate()-1),{startDate:Y(a),endDate:Y(i)}}function en(e){let t=new Date(e.slice(0,10)+`T00:00:00Z`),n=(6-t.getUTCDay()+7)%7||7,r=new Date(t);r.setUTCDate(r.getUTCDate()+n);let i=new Date(r);return i.setUTCDate(i.getUTCDate()+1),{startDate:Y(r),endDate:Y(i)}}function Y(e){return e.toISOString().slice(0,10)}function tn(e,t){let n=[],r=new Date(e+`T00:00:00Z`),i=new Date(t+`T00:00:00Z`);for(;r<=i;)n.push(Y(r)),r.setUTCDate(r.getUTCDate()+1);return n}function nn(e){if(e.length<2)return!1;let t=e[0];for(let n=1;n<e.length;n++){let r=e[n];if(r.country_code!==t.country_code||Math.abs(r.latitude-t.latitude)>1||Math.abs(r.longitude-t.longitude)>1)return!0}return!1}function rn(e){let t=[e.name];return e.admin1&&t.push(e.admin1),t.push(e.country),t.push(`lat=${e.latitude}, lon=${e.longitude}`),t.join(`, `)}function X(e,t,n){let r=`=== Geocoding ===\nURL: ${e.requestUrl}\nFetchedAt: ${e.fetchedAt}\n`+e.rawExcerpt.slice(0,1e3)+`\n\n=== Archive ===\nURL: ${t.requestUrl}\nFetchedAt: ${t.fetchedAt}\n`+t.rawExcerpt.slice(0,800)+`\n\n=== Summary ===\n${n}`;return t.rawSha256===null?{source:`Open-Meteo Geocoding API + Open-Meteo Archive API`,requestUrl:t.requestUrl,fetchedAt:t.fetchedAt,rawExcerpt:r.slice(0,4096),rawSha256:null,rawSha256NullReason:`archive fetch failed — see summary`,fromCache:t.fromCache}:{source:`Open-Meteo Geocoding API + Open-Meteo Archive API`,requestUrl:t.requestUrl,fetchedAt:t.fetchedAt,rawExcerpt:r.slice(0,4096),rawSha256:t.rawSha256,fromCache:t.fromCache}}function an(e){return e instanceof F||e instanceof I&&e.status===429?`rate_limited`:`http_error`}function Z(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}var on=`https://api.worldbank.org/v2/country`,sn={kind:`relative`,value:.01},cn={"united states":{code:`USA`},"united states of america":{code:`USA`},usa:{code:`USA`},us:{code:`USA`},canada:{code:`CAN`},mexico:{code:`MEX`},brazil:{code:`BRA`},argentina:{code:`ARG`},chile:{code:`CHL`},colombia:{code:`COL`},peru:{code:`PER`},venezuela:{code:`VEN`},ecuador:{code:`ECU`},bolivia:{code:`BOL`},uruguay:{code:`URY`},paraguay:{code:`PRY`},"costa rica":{code:`CRI`},panama:{code:`PAN`},cuba:{code:`CUB`},"puerto rico":{code:`PRI`},jamaica:{code:`JAM`},haiti:{code:`HTI`},"dominican republic":{code:`DOM`},guatemala:{code:`GTM`},honduras:{code:`HND`},"el salvador":{code:`SLV`},nicaragua:{code:`NIC`},trinidad:{code:`TTO`},"trinidad and tobago":{code:`TTO`},guyana:{code:`GUY`},suriname:{code:`SUR`},"united kingdom":{code:`GBR`},uk:{code:`GBR`},britain:{code:`GBR`},"great britain":{code:`GBR`},england:{code:`GBR`},germany:{code:`DEU`},france:{code:`FRA`},italy:{code:`ITA`},spain:{code:`ESP`},netherlands:{code:`NLD`},holland:{code:`NLD`},belgium:{code:`BEL`},switzerland:{code:`CHE`},austria:{code:`AUT`},sweden:{code:`SWE`},norway:{code:`NOR`},denmark:{code:`DNK`},finland:{code:`FIN`},poland:{code:`POL`},"czech republic":{code:`CZE`},czechia:{code:`CZE`},hungary:{code:`HUN`},romania:{code:`ROU`},slovakia:{code:`SVK`},bulgaria:{code:`BGR`},croatia:{code:`HRV`},serbia:{code:`SRB`},greece:{code:`GRC`},portugal:{code:`PRT`},ireland:{code:`IRL`},ukraine:{code:`UKR`},russia:{code:`RUS`},"russian federation":{code:`RUS`},turkey:{code:`TUR`},belarus:{code:`BLR`},"north macedonia":{code:`MKD`},albania:{code:`ALB`},"bosnia and herzegovina":{code:`BIH`},bosnia:{code:`BIH`},kosovo:{code:`XKX`},montenegro:{code:`MNE`},slovenia:{code:`SVN`},luxembourg:{code:`LUX`},iceland:{code:`ISL`},estonia:{code:`EST`},latvia:{code:`LVA`},lithuania:{code:`LTU`},moldova:{code:`MDA`},"north cyprus":{code:`CYP`},cyprus:{code:`CYP`},malta:{code:`MLT`},china:{code:`CHN`},japan:{code:`JPN`},"south korea":{code:`KOR`},korea:{code:`KOR`},india:{code:`IND`},indonesia:{code:`IDN`},pakistan:{code:`PAK`},bangladesh:{code:`BGD`},vietnam:{code:`VNM`},"viet nam":{code:`VNM`},thailand:{code:`THA`},malaysia:{code:`MYS`},philippines:{code:`PHL`},myanmar:{code:`MMR`},"sri lanka":{code:`LKA`},cambodia:{code:`KHM`},laos:{code:`LAO`},singapore:{code:`SGP`},taiwan:{code:`TWN`},"hong kong":{code:`HKG`},nepal:{code:`NPL`},mongolia:{code:`MNG`},"north korea":{code:`PRK`},"south korea (republic of korea)":{code:`KOR`},"saudi arabia":{code:`SAU`},iran:{code:`IRN`},iraq:{code:`IRQ`},israel:{code:`ISR`},"united arab emirates":{code:`ARE`},uae:{code:`ARE`},egypt:{code:`EGY`},jordan:{code:`JOR`},kuwait:{code:`KWT`},qatar:{code:`QAT`},oman:{code:`OMN`},bahrain:{code:`BHR`},yemen:{code:`YEM`},syria:{code:`SYR`},lebanon:{code:`LBN`},nigeria:{code:`NGA`},"south africa":{code:`ZAF`},kenya:{code:`KEN`},ghana:{code:`GHA`},ethiopia:{code:`ETH`},tanzania:{code:`TZA`},uganda:{code:`UGA`},mozambique:{code:`MOZ`},angola:{code:`AGO`},cameroon:{code:`CMR`},"ivory coast":{code:`CIV`},"côte d'ivoire":{code:`CIV`},senegal:{code:`SEN`},mali:{code:`MLI`},niger:{code:`NER`},"burkina faso":{code:`BFA`},morocco:{code:`MAR`},algeria:{code:`DZA`},tunisia:{code:`TUN`},libya:{code:`LBY`},sudan:{code:`SDN`},somalia:{code:`SOM`},rwanda:{code:`RWA`},zimbabwe:{code:`ZWE`},zambia:{code:`ZMB`},botswana:{code:`BWA`},namibia:{code:`NAM`},madagascar:{code:`MDG`},congo:{codes:[`COD`,`COG`],names:[`Democratic Republic of the Congo (COD)`,`Republic of Congo (COG)`]},"democratic republic of the congo":{code:`COD`},"republic of the congo":{code:`COG`},drc:{code:`COD`},"south sudan":{code:`SSD`},australia:{code:`AUS`},"new zealand":{code:`NZL`},"papua new guinea":{code:`PNG`},fiji:{code:`FJI`}},ln={population:{code:`SP.POP.TOTL`,name:`Population, total`,unit:`persons`,aliases:[`total population`,`pop`],conversions:{billion:1e9,millions:1e6,million:1e6}},"population growth":{code:`SP.POP.GROW`,name:`Population growth (annual %)`,unit:`annual %`,aliases:[`pop growth`]},gdp:{code:`NY.GDP.MKTP.CD`,name:`GDP (current US$)`,unit:`current US$`,aliases:[`gross domestic product`]},"gdp growth":{code:`NY.GDP.MKTP.KD.ZG`,name:`GDP growth (annual %)`,unit:`annual %`,aliases:[`gdp annual growth`,`economic growth`]},"gdp per capita":{code:`NY.GDP.PCAP.CD`,name:`GDP per capita (current US$)`,unit:`current US$`,aliases:[`gdp per person`,`income per capita`,`gdp per head`]},"gni per capita":{code:`NY.GNP.PCAP.CD`,name:`GNI per capita, Atlas method (current US$)`,unit:`current US$`,aliases:[`gnp per capita`]},inflation:{code:`FP.CPI.TOTL.ZG`,name:`Inflation, consumer prices (annual %)`,unit:`annual %`,aliases:[`consumer price inflation`,`cpi inflation`,`inflation rate`,`consumer inflation`]},exports:{code:`NE.EXP.GNFS.CD`,name:`Exports of goods and services (current US$)`,unit:`current US$`,aliases:[`total exports`]},imports:{code:`NE.IMP.GNFS.CD`,name:`Imports of goods and services (current US$)`,unit:`current US$`,aliases:[`total imports`]},unemployment:{code:`SL.UEM.TOTL.ZS`,name:`Unemployment, total (% of total labor force) (modeled ILO estimate)`,unit:`% of labor force`,aliases:[`unemployment rate`,`jobless rate`]},"poverty rate":{code:`SI.POV.DDAY`,name:`Poverty headcount ratio at $2.15 a day (2017 PPP) (% of population)`,unit:`% of population`,aliases:[`poverty headcount`,`extreme poverty rate`]},"life expectancy":{code:`SP.DYN.LE00.IN`,name:`Life expectancy at birth, total (years)`,unit:`years`,aliases:[`life expectancy at birth`]},"infant mortality":{code:`SP.DYN.IMRT.IN`,name:`Mortality rate, infant (per 1,000 live births)`,unit:`per 1,000 live births`,aliases:[`infant mortality rate`]},"co2 emissions":{code:`EN.ATM.CO2E.KT`,name:`CO2 emissions (kt)`,unit:`kt`,aliases:[`carbon dioxide emissions`,`co2`]},"literacy rate":{code:`SE.ADT.LITR.ZS`,name:`Literacy rate, adult total (% of people ages 15 and above)`,unit:`% of adults`,aliases:[`adult literacy rate`]},"government debt":{code:`GC.DOD.TOTL.GD.ZS`,name:`Central government debt, total (% of GDP)`,unit:`% of GDP`,aliases:[`national debt`,`public debt`]},"foreign reserves":{code:`FI.RES.TOTL.CD`,name:`Total reserves (includes gold, current US$)`,unit:`current US$`,aliases:[`international reserves`,`forex reserves`]}},un=new Map;for(let[e,t]of Object.entries(ln)){un.set(e,e);for(let n of t.aliases??[])un.set(n,e)}var dn=class{domain=`statistic`;async verify(e,t){let{cache:n,signal:r}=t,i=fn(),a=hn(e);if(a===null)return this._unverifiablePacket(e,`missing_year`,`boltseam://statistics/unverifiable/missing_year`,i,`No year found in sub-claim entities (year) or dateExpr. A statistic without a year cannot be settled — the value changes annually.`,`no fetch attempted — missing year (Req 1.2)`);let o=mn(e.entities.country)??null;if(o===null)return this._unverifiablePacket(e,`missing_country`,`boltseam://statistics/unverifiable/missing_country`,i,`No country found in sub-claim entities (country). Cannot query without a country.`,`no fetch attempted — missing country (Req 1.3)`);let s=gn(o);if(s.kind===`not_found`)return this._unverifiablePacket(e,`missing_country`,`boltseam://statistics/unverifiable/missing_country`,i,`Country name "${o}" is not in the checked-in country table. No fuzzy match is attempted; add the country to the table to verify this claim.`,`no fetch attempted — country not in table (Req 1.3)`);if(s.kind===`ambiguous`)return this._unverifiablePacket(e,`ambiguous_country`,`boltseam://statistics/unverifiable/ambiguous_country`,i,`Country name "${o}" is ambiguous. Candidates: ${s.candidates.join(`; `)}. Specify the country more precisely.`,`no fetch attempted — ambiguous country (Req 1.4)`);let c=s.code,l=mn(e.entities.indicator)??null;if(l===null)return this._unverifiablePacket(e,`unknown_indicator`,`boltseam://statistics/unverifiable/unknown_indicator`,i,`No indicator found in sub-claim entities (indicator). Cannot query without an indicator.`,`no fetch attempted — missing indicator (Req 2.2)`);let u=_n(l);if(u===null)return this._unverifiablePacket(e,`unknown_indicator`,`boltseam://statistics/unverifiable/unknown_indicator`,i,`Indicator name "${l}" is not in the checked-in indicator table. No approximation is attempted; add the indicator to the table to verify this claim.`,`no fetch attempted — indicator not in table (Req 2.2)`);let d=ln[u],f=e.unit??null,p=1;if(f!==null){let t=f.toLowerCase().trim();if(t!==d.unit.toLowerCase().trim()){let n=d.conversions?.[t]??null;if(n===null)return this._unverifiablePacket(e,`unknown_indicator`,`boltseam://statistics/unverifiable/unit_mismatch`,i,`Claimed unit "${f}" differs from published unit "${d.unit}" for indicator "${d.name}". No deterministic conversion is defined for this pair. Verdict cannot be computed without silent unit substitution (Req 3.3).`,`no fetch attempted — unit mismatch (Req 3.3)`);p=n}}let m=pn(c,d.code,a),h,g,_;try{let e=await L(m,n,r);h=e.body,g=e.fetchedAt,_=e.fromCache}catch(t){return t instanceof F?this._errorPacket(e,`rate_limited`,m,fn()):(t instanceof I,this._errorPacket(e,`http_error`,m,fn()))}let v;try{if(v=JSON.parse(h),!Array.isArray(v)||v.length<2||!Array.isArray(v[1]))return this._errorPacket(e,`parse_error`,m,g)}catch{return this._errorPacket(e,`parse_error`,m,g)}let y=v[1],b=y.find(e=>e.date===String(a))??null,x=b?.value??null,S=await R(h),C={source:`World Bank Indicators API`,requestUrl:m,fetchedAt:g,rawExcerpt:h.slice(0,2048),rawSha256:S,fromCache:_,notes:[`Country: ${o} → ISO alpha-3: ${c}`,`Indicator: ${l} → ${d.code} (${d.name})`,`Requested year: ${a}`,`Published unit: ${d.unit}`,`Fetch method: direct browser (World Bank API allows CORS) — no proxy`,`Fetch time: ${g} UTC — World Bank figures are periodically revised; this verdict reflects today's published value`].join(`
`)};if(x===null){let t=y.length===0?`The API returned no data points for ${c}/${d.code}/${a}. This indicator may not be reported for this country or year.`:`The API returned a null value for ${c}/${d.code}/${a}. No data is available for this country/indicator/year combination.`;return{subClaimId:e.id,organ:`statistics`,verdict:`unverifiable`,reason:`no_value_for_year`,claimedValue:e.statedValue,observedValue:null,unit:d.unit,tolerance:null,notes:[],provenance:{source:C.source,requestUrl:C.requestUrl,fetchedAt:C.fetchedAt,rawExcerpt:C.rawExcerpt+`
`+t,rawSha256:C.rawSha256,fromCache:C.fromCache}}}let w=e.statedValue===null?null:e.statedValue*p;if(w===null)return{subClaimId:e.id,organ:`statistics`,verdict:`unverifiable`,reason:`missing_operands`,claimedValue:null,observedValue:x,unit:d.unit,tolerance:null,notes:[],provenance:{source:C.source,requestUrl:C.requestUrl,fetchedAt:C.fetchedAt,rawExcerpt:C.rawExcerpt+`\nObserved ${d.name} for ${o} in ${a}: ${x} ${d.unit}\n${C.notes}`,rawSha256:C.rawSha256,fromCache:C.fromCache}};let{verdict:T}=P(w,x,sn),E=b?.date??String(a),D=`Claimed: ${e.statedValue}${f?` `+f:``}`+(p===1?``:` (scaled to ${w} ${d.unit})`)+`; Observed: ${x} ${d.unit} (year: ${E}).\nTolerance: 1% relative. Verdict: ${T}.\n`+C.notes;return{subClaimId:e.id,organ:`statistics`,verdict:T,reason:null,claimedValue:w,observedValue:x,unit:d.unit,tolerance:sn,notes:[],provenance:{source:C.source,requestUrl:C.requestUrl,fetchedAt:C.fetchedAt,rawExcerpt:C.rawExcerpt+`
`+D,rawSha256:C.rawSha256,fromCache:C.fromCache}}}_unverifiablePacket(e,t,n,r,i,a){return{subClaimId:e.id,organ:`statistics`,verdict:`unverifiable`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`World Bank Indicators API`,requestUrl:n,fetchedAt:r,rawExcerpt:i,rawSha256:null,rawSha256NullReason:a}}}_errorPacket(e,t,n,r){return{subClaimId:e.id,organ:`statistics`,verdict:`source_error`,reason:t,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`World Bank Indicators API`,requestUrl:n,fetchedAt:r,rawExcerpt:``,rawSha256:null,rawSha256NullReason:`fetch failed with reason: ${t}`}}}};function fn(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}function pn(e,t,n){return`${on}/${e}/indicator/${t}?${new URLSearchParams({date:String(n),format:`json`,per_page:`1`}).toString()}`}function mn(e){if(typeof e==`string`&&e.length>0)return e}function hn(e){let t=e.entities.year;if(typeof t==`number`){let e=Math.round(t);if(e>=1960&&e<=2100)return e}if(typeof t==`string`&&/^\d{4}$/.test(t.trim())){let e=parseInt(t.trim(),10);if(e>=1960&&e<=2100)return e}let n=(e.dateExpr??``).trim().match(/\b((?:19|20)\d{2})\b/);if(n){let e=parseInt(n[1],10);if(e>=1960&&e<=2100)return e}return null}function gn(e){let t=cn[e.toLowerCase().trim()];return t===void 0?{kind:`not_found`}:`code`in t?{kind:`ok`,code:t.code}:{kind:`ambiguous`,candidates:t.names}}function _n(e){let t=e.toLowerCase().trim();return un.get(t)??null}var vn={kind:`relative`,value:.001},yn={kind:`absolute`,value:.5,unit:`units`};function bn(){return new Date().toISOString().replace(/\.\d+Z$/,`Z`)}function Q(e){if(!isFinite(e))return String(e);let[t,n]=e.toPrecision(10).replace(/\.?0+$/,``).split(`.`),r=t.replace(/\B(?=(\d{3})+(?!\d))/g,`,`);return n===void 0?r:`${r}.${n}`}function xn(e){let{kind:t,values:n,statedResult:r}=e;switch(t){case`percentage_change`:{let e=n[0],t=n[1]??r,i=(t-e)/e*100;return{observed:i,claimed:r,unit:`%`,tolerance:vn,steps:[`Start value: ${Q(e)}`,`End value: ${Q(t)}`,`Change: ${Q(t)} − ${Q(e)} = ${Q(t-e)}`,`Percentage: (${Q(t-e)} ÷ ${Q(e)}) × 100 = ${Q(i)}%`,`Claimed: ${Q(r)}%`].join(`
`)}}case`multiple`:{let e=n[0],t=n[1]??r,i=t/e;return{observed:i,claimed:r,unit:`×`,tolerance:vn,steps:[`Start value: ${Q(e)}`,`End value: ${Q(t)}`,`Multiple: ${Q(t)} ÷ ${Q(e)} = ${Q(i)}×`,`Claimed: ${Q(r)}×`].join(`
`)}}case`sum`:{let e;e=n.length>=2?n.slice(0,-1):n;let t=e.reduce((e,t)=>e+t,0),i=e.map(Q).join(` + `);return{observed:t,claimed:r,unit:`units`,tolerance:yn,steps:[`Addends: ${i}`,`Sum: ${i} = ${Q(t)}`,`Claimed: ${Q(r)}`].join(`
`)}}case`difference`:{let e=n[0],t=n[1],i=e-t;return{observed:i,claimed:r,unit:`units`,tolerance:yn,steps:[`Minuend: ${Q(e)}`,`Subtrahend: ${Q(t)}`,`Difference: ${Q(e)} − ${Q(t)} = ${Q(i)}`,`Claimed: ${Q(r)}`].join(`
`)}}}}var Sn=class{domain=`arithmetic`;async verify(e,t){let n=bn();if(e.arithmeticOperands===null)return{subClaimId:e.id,organ:`abacus`,verdict:`unverifiable`,reason:`missing_operands`,claimedValue:e.statedValue,observedValue:null,unit:e.unit,tolerance:null,notes:[],provenance:{source:`local recomputation`,requestUrl:`boltseam://abacus/local`,fetchedAt:n,rawExcerpt:`No arithmetic operands available; cannot recompute.`,rawSha256:null,rawSha256NullReason:`local recomputation — no network response to hash`}};let{observed:r,claimed:i,unit:a,tolerance:o,steps:s}=xn(e.arithmeticOperands),{verdict:c}=P(i,r,o);return{subClaimId:e.id,organ:`abacus`,verdict:c,reason:null,claimedValue:i,observedValue:r,unit:e.unit??a,tolerance:o,notes:[],provenance:{source:`local recomputation`,requestUrl:`boltseam://abacus/local`,fetchedAt:n,rawExcerpt:s,rawSha256:null,rawSha256NullReason:`local recomputation — no network response to hash`}}}};async function Cn(e,t){let n=new Ue(1e4);return n.register(new it(null)).register(new mt).register(new xt).register(new kt).register(new Wt).register(new dn).register(new Sn),tt(e,await n.dispatch(e,{onStatus:t,anchorDate:e.createdAt}))}var wn=`
/* ── Boltseam app shell ────────────────────────────────────────────────── */
body {
  margin: 0;
  background: #f4f5f7;
  font-family: system-ui, -apple-system, sans-serif;
  color: #1a1a1a;
}

.app-header {
  max-width: 56rem;
  margin: 0 auto;
  padding: 2rem 1rem 0.5rem;
}
.app-header h1 {
  margin: 0;
  font-size: 2rem;
  letter-spacing: -0.02em;
}
.app-header p {
  margin: 0.35rem 0 0;
  color: #555;
  font-size: 1rem;
  line-height: 1.5;
}

/* Intake form */
.intake-form {
  max-width: 56rem;
  margin: 1rem auto;
  padding: 1rem;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  box-sizing: border-box;
}
.intake-form textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 0.75rem;
  font: inherit;
  line-height: 1.5;
  border: 1px solid #bbb;
  border-radius: 4px;
  resize: vertical;
}
.intake-form textarea:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
}
.char-counter {
  align-self: flex-end;
  font-size: 0.8rem;
  color: #777;
}
.field-error {
  margin: 0;
  color: #b91c1c;
  font-size: 0.9rem;
}
.credential-warning {
  padding: 0.5rem 0.75rem;
  background: #fffbeb;
  border: 1px solid #f59e0b;
  border-radius: 4px;
  font-size: 0.9rem;
}
.intake-submit {
  align-self: flex-start;
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.55rem 1.25rem;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}
.intake-submit:hover {
  background: #1d4ed8;
}
.intake-submit:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

/* Pipeline status line */
.pipeline-status {
  max-width: 56rem;
  margin: 0.5rem auto;
  padding: 0 1rem;
  font-size: 0.95rem;
  color: #333;
  box-sizing: border-box;
}

/* Correction UI */
.correction-ui {
  max-width: 56rem;
  margin: 1rem auto;
  padding: 1rem;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 6px;
  box-sizing: border-box;
}
.correction-heading {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
  color: #333;
}
.correction-highlight-zone {
  padding: 0.75rem;
  background: #f9f9f9;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  line-height: 1.6;
  white-space: pre-wrap;
}
.correction-span-mark {
  background: #fef08a;
  border-radius: 2px;
  padding: 0 1px;
}
.correction-card-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.correction-card {
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 0.75rem;
}
.correction-card-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.correction-card-id {
  font-family: ui-monospace, monospace;
  font-size: 0.8rem;
  color: #555;
}
.correction-card-domain {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: #e0e7ff;
  color: #3730a3;
}
.correction-card-edited-flag {
  font-size: 0.75rem;
  color: #b45309;
}
.correction-card-text {
  margin: 0.5rem 0;
  line-height: 1.5;
}
.correction-card-original {
  font-size: 0.85rem;
  color: #666;
}
.correction-card-actions,
.correction-toolbar {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
}
.correction-btn {
  background: #fff;
  color: #1a1a1a;
  border: 1px solid #bbb;
  border-radius: 4px;
  padding: 0.35rem 0.8rem;
  font-size: 0.85rem;
  cursor: pointer;
}
.correction-btn:hover {
  background: #f0f0f0;
}
.correction-btn:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.correction-btn--confirm {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
  font-weight: 600;
}
.correction-btn--confirm:hover {
  background: #1d4ed8;
}
.correction-btn--delete:hover {
  background: #fef2f2;
  border-color: #fca5a5;
}
.correction-error {
  margin-top: 0.75rem;
  padding: 0.5rem 0.75rem;
  background: #fef2f2;
  border: 1px solid #fca5a5;
  border-radius: 4px;
  color: #991b1b;
  font-size: 0.9rem;
}
.correction-modal {
  border: 1px solid #bbb;
  border-radius: 6px;
  padding: 1rem;
  max-width: 32rem;
  width: calc(100% - 2rem);
}
.correction-modal-textarea,
.correction-modal-select,
.correction-modal-input {
  width: 100%;
  box-sizing: border-box;
  margin: 0.25rem 0 0.75rem;
  padding: 0.5rem;
  font: inherit;
  border: 1px solid #bbb;
  border-radius: 4px;
}

/* Hand-off confirmation (audit header above the progress list) */
.handoff-confirmation {
  max-width: 56rem;
  margin: 1rem auto 0;
  padding: 0 1rem;
  box-sizing: border-box;
}
.handoff-confirmation h2 {
  margin: 0 0 0.25rem;
  font-size: 1.25rem;
  color: #333;
}
.handoff-confirmation p {
  margin: 0;
  color: #555;
  font-size: 0.9rem;
}
.handoff-confirmation ul {
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
  color: #555;
  font-size: 0.85rem;
}
`;function Tn(){if(document.getElementById(`boltseam-app-styles`))return;let e=document.createElement(`style`);e.id=`boltseam-app-styles`,e.textContent=wn,document.head.appendChild(e)}Re(),Tn();var $=document.getElementById(`app`);if(!$)throw Error(`Root #app element not found`);var En=document.createElement(`header`);En.className=`app-header`;var Dn=document.createElement(`h1`);Dn.textContent=`Boltseam`;var On=document.createElement(`p`);On.textContent=`Paste a claim post. Boltseam cuts it into checkable pieces, sends each piece to a specialist verifier backed by a public data source, and stitches the evidence into one audit report.`,En.append(Dn,On),$.appendChild(En);var kn=new v;o($,{onSubmit:async e=>{let t=document.createElement(`p`);t.className=`pipeline-status`,t.textContent=`Decomposing… (fixture mode)`,$.appendChild(t);let n=await kn.decompose(e.trimmed);if(!n.ok){t.textContent=`⚠ ${n.message}`;return}t.textContent=`✓ ${n.subClaims.length} sub-claims extracted`+(n.source===`fixture`?` [fixture mode]`:``);let r=te(n.subClaims,e.original),i=document.createElement(`div`);i.id=`correction-ui-root`,$.appendChild(i);let a=null;a=se(i,r,e.original,{onConfirm:async t=>{let n=le(t,e.original);a&&=(a(),null);let r=document.createElement(`section`);r.className=`audit-progress`;let i=document.createElement(`h2`);i.textContent=`Audit in progress`;let o=document.createElement(`p`);o.textContent=`Audit ID: ${n.auditId} · ${n.subClaims.length} sub-claim(s) · Started at ${n.createdAt}`;let s=document.createElement(`ul`);s.className=`sub-claim-status-list`;let c=new Map;for(let e of n.subClaims){let t=document.createElement(`li`);t.id=`status-${e.id}`,t.textContent=`[${e.id}] (${e.domain}) ${e.text.slice(0,60)}… — queued`,s.appendChild(t),c.set(e.id,t)}r.append(i,o,s),$.appendChild(r);try{let e=await Cn(n,e=>{let t=c.get(e.subClaimId);if(t){let[n]=t.textContent?.split(` — `)??[``];t.textContent=`${n} — ${e.status}`}});r.remove();let t=document.createElement(`div`);t.id=`report-root`,$.appendChild(t),ke(t,e);let i=document.createElement(`button`);i.className=`download-export-button`,i.textContent=`Download static HTML export`,i.setAttribute(`aria-label`,`Download static HTML export of this audit report`),i.addEventListener(`click`,()=>{Fe(e)}),t.insertBefore(i,t.firstChild)}catch(e){r.remove();let t=document.createElement(`section`);t.className=`audit-error`,t.setAttribute(`role`,`alert`);let n=document.createElement(`h2`);n.textContent=`Audit failed`;let i=document.createElement(`p`);i.textContent=e instanceof Error?e.message:`An unexpected error occurred during the audit.`;let a=document.createElement(`pre`);a.textContent=e instanceof Error&&e.stack?e.stack:String(e),t.append(n,i,a),$.appendChild(t),console.error(`Audit orchestration failed:`,e)}}})}});