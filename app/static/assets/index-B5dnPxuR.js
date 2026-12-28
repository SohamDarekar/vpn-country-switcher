var we,w,Rn,Tn,q,vn,Bn,Dn,qe,Ne,ae,Hn,ln,Qe,Xe,On,Ie={},Le=[],pt=/acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i,me=Array.isArray;function H(e,n){for(var t in n)e[t]=n[t];return e}function cn(e){e&&e.parentNode&&e.parentNode.removeChild(e)}function J(e,n,t){var r,o,s,c={};for(s in n)s=="key"?r=n[s]:s=="ref"?o=n[s]:c[s]=n[s];if(arguments.length>2&&(c.children=arguments.length>3?we.call(arguments,2):t),typeof e=="function"&&e.defaultProps!=null)for(s in e.defaultProps)c[s]===void 0&&(c[s]=e.defaultProps[s]);return ue(e,c,r,o,null)}function ue(e,n,t,r,o){var s={type:e,props:n,key:t,ref:r,__k:null,__:null,__b:0,__e:null,__c:null,constructor:void 0,__v:o??++Rn,__i:-1,__u:0};return o==null&&w.vnode!=null&&w.vnode(s),s}function N(e){return e.children}function de(e,n){this.props=e,this.context=n}function X(e,n){if(n==null)return e.__?X(e.__,e.__i+1):null;for(var t;n<e.__k.length;n++)if((t=e.__k[n])!=null&&t.__e!=null)return t.__e;return typeof e.type=="function"?X(e):null}function gt(e){if(e.__P&&e.__d){var n=e.__v,t=n.__e,r=[],o=[],s=H({},n);s.__v=n.__v+1,w.vnode&&w.vnode(s),an(e.__P,s,n,e.__n,e.__P.namespaceURI,32&n.__u?[t]:null,r,t??X(n),!!(32&n.__u),o),s.__v=n.__v,s.__.__k[s.__i]=s,zn(r,s,o),n.__e=n.__=null,s.__e!=t&&Un(s)}}function Un(e){if((e=e.__)!=null&&e.__c!=null)return e.__e=e.__c.base=null,e.__k.some(function(n){if(n!=null&&n.__e!=null)return e.__e=e.__c.base=n.__e}),Un(e)}function Ze(e){(!e.__d&&(e.__d=!0)&&q.push(e)&&!Ae.__r++||vn!=w.debounceRendering)&&((vn=w.debounceRendering)||Bn)(Ae)}function Ae(){try{for(var e,n=1;q.length;)q.length>n&&q.sort(Dn),e=q.shift(),n=q.length,gt(e)}finally{q.length=Ae.__r=0}}function Vn(e,n,t,r,o,s,c,a,d,u,h){var v,l,f,_,P,k,S=r&&r.__k||Le,g=n.length;for(d=wt(t,n,S,d,g),v=0;v<g;v++)(f=t.__k[v])!=null&&(l=f.__i!=-1&&S[f.__i]||Ie,f.__i=v,k=an(e,f,l,o,s,c,a,d,u,h),_=f.__e,f.ref&&l.ref!=f.ref&&(l.ref&&un(l.ref,null,f),h.push(f.ref,f.__c||_,f)),P==null&&_!=null&&(P=_),4&f.__u?(d=jn(f,d,e),l.__e&&(l.__e=null)):typeof f.type=="function"&&k!==void 0?d=k:_&&(d=_.nextSibling),f.__u&=-7);return t.__e=P,d}function wt(e,n,t,r,o){var s,c,a,d,u,h=t.length,v=h,l=0;for(e.__k=new Array(o),s=0;s<o;s++)(c=n[s])!=null&&typeof c!="boolean"&&typeof c!="function"?(typeof c=="string"||typeof c=="number"||typeof c=="bigint"||c.constructor==String?c=e.__k[s]=ue(null,c,null,null,null):me(c)?c=e.__k[s]=ue(N,{children:c},null,null,null):c.constructor===void 0&&c.__b>0?c=e.__k[s]=ue(c.type,c.props,c.key,c.ref?c.ref:null,c.__v):e.__k[s]=c,d=s+l,c.__=e,c.__b=e.__b+1,a=null,(u=c.__i=mt(c,t,d,v))!=-1&&(v--,(a=t[u])&&(a.__u|=2)),a==null||a.__v==null?(u==-1&&(o>h?l--:o<h&&l++),typeof c.type!="function"&&(c.__u|=4)):u!=d&&(u==d-1?l--:u==d+1?l++:(u>d?l--:l++,c.__u|=4))):e.__k[s]=null;if(v)for(s=0;s<h;s++)(a=t[s])!=null&&(2&a.__u)==0&&(a.__e==r&&(r=X(a)),Jn(a,a));return r}function jn(e,n,t){var r,o;if(typeof e.type=="function"){for(r=e.__k,o=0;r&&o<r.length;o++)r[o]&&(r[o].__=e,n=jn(r[o],n,t));return n}e.__e!=n&&(n&&e.type&&!n.parentNode&&(n=X(e)),n=t.insertBefore(e.__e,n||null));do n=n&&n.nextSibling;while(n!=null&&n.nodeType==8);return n}function Fn(e,n){return n=n||[],e==null||typeof e=="boolean"||(me(e)?e.some(function(t){Fn(t,n)}):n.push(e)),n}function mt(e,n,t,r){var o,s,c,a=e.key,d=e.type,u=n[t],h=u!=null&&(2&u.__u)==0;if(u===null&&a==null||h&&a==u.key&&d==u.type)return t;if(r>(h?1:0)){for(o=t-1,s=t+1;o>=0||s<n.length;)if((u=n[c=o>=0?o--:s++])!=null&&(2&u.__u)==0&&a==u.key&&d==u.type)return c}return-1}function _n(e,n,t){n[0]=="-"?e.setProperty(n,t??""):e[n]=t==null?"":typeof t!="number"||pt.test(n)?t:t+"px"}function Ce(e,n,t,r,o){var s,c;e:if(n=="style")if(typeof t=="string")e.style.cssText=t;else{if(typeof r=="string"&&(e.style.cssText=r=""),r)for(n in r)t&&n in t||_n(e.style,n,"");if(t)for(n in t)r&&t[n]==r[n]||_n(e.style,n,t[n])}else if(n[0]=="o"&&n[1]=="n")s=n!=(n=n.replace(Hn,"$1")),c=n.toLowerCase(),n=c in e||n=="onFocusOut"||n=="onFocusIn"?c.slice(2):n.slice(2),e.l||(e.l={}),e.l[n+s]=t,t?r?t[ae]=r[ae]:(t[ae]=ln,e.addEventListener(n,s?Xe:Qe,s)):e.removeEventListener(n,s?Xe:Qe,s);else{if(o=="http://www.w3.org/2000/svg")n=n.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(n!="width"&&n!="height"&&n!="href"&&n!="list"&&n!="form"&&n!="tabIndex"&&n!="download"&&n!="rowSpan"&&n!="colSpan"&&n!="role"&&n!="popover"&&n in e)try{e[n]=t??"";break e}catch{}typeof t=="function"||(t==null||t===!1&&n[4]!="-"?e.removeAttribute(n):e.setAttribute(n,n=="popover"&&t==1?"":t))}}function pn(e){return function(n){if(this.l){var t=this.l[n.type+e];if(n[Ne]==null)n[Ne]=ln++;else if(n[Ne]<t[ae])return;return t(w.event?w.event(n):n)}}}function an(e,n,t,r,o,s,c,a,d,u){var h,v,l,f,_,P,k,S,g,I,B,U,G,xe,te,C,L=n.type;if(n.constructor!==void 0)return null;128&t.__u&&(d=!!(32&t.__u),s=[a=n.__e=t.__e]),(h=w.__b)&&h(n);e:if(typeof L=="function"){v=c.length;try{if(g=n.props,I=L.prototype&&L.prototype.render,B=(h=L.contextType)&&r[h.__c],U=h?B?B.props.value:h.__:r,t.__c?S=(l=n.__c=t.__c).__=l.__E:(I?n.__c=l=new L(g,U):(n.__c=l=new de(g,U),l.constructor=L,l.render=bt),B&&B.sub(l),l.state||(l.state={}),l.__n=r,f=l.__d=!0,l.__h=[],l._sb=[]),I&&l.__s==null&&(l.__s=l.state),I&&L.getDerivedStateFromProps!=null&&(l.__s==l.state&&(l.__s=H({},l.__s)),H(l.__s,L.getDerivedStateFromProps(g,l.__s))),_=l.props,P=l.state,l.__v=n,f)I&&L.getDerivedStateFromProps==null&&l.componentWillMount!=null&&l.componentWillMount(),I&&l.componentDidMount!=null&&l.__h.push(l.componentDidMount);else{if(I&&L.getDerivedStateFromProps==null&&g!==_&&l.componentWillReceiveProps!=null&&l.componentWillReceiveProps(g,U),n.__v==t.__v||!l.__e&&l.shouldComponentUpdate!=null&&l.shouldComponentUpdate(g,l.__s,U)===!1){n.__v!=t.__v&&(l.props=g,l.state=l.__s,l.__d=!1),n.__e=t.__e,n.__k=t.__k,n.__k.some(function(z){z&&(z.__=n)}),Le.push.apply(l.__h,l._sb),l._sb=[],l.__h.length&&c.push(l),a=X(t);break e}l.componentWillUpdate!=null&&l.componentWillUpdate(g,l.__s,U),I&&l.componentDidUpdate!=null&&l.__h.push(function(){l.componentDidUpdate(_,P,k)})}if(l.context=U,l.props=g,l.__P=e,l.__e=!1,G=w.__r,xe=0,I)l.state=l.__s,l.__d=!1,G&&G(n),h=l.render(l.props,l.state,l.context),Le.push.apply(l.__h,l._sb),l._sb=[];else do l.__d=!1,G&&G(n),h=l.render(l.props,l.state,l.context),l.state=l.__s;while(l.__d&&++xe<25);l.state=l.__s,l.getChildContext!=null&&(r=H(H({},r),l.getChildContext())),I&&!f&&l.getSnapshotBeforeUpdate!=null&&(k=l.getSnapshotBeforeUpdate(_,P)),te=h!=null&&h.type===N&&h.key==null?qn(h.props.children):h,a=Vn(e,me(te)?te:[te],n,t,r,o,s,c,a,d,u),l.base=n.__e,n.__u&=-161,l.__h.length&&c.push(l),S&&(l.__E=l.__=null)}catch(z){if(c.length=v,n.__v=null,d||s!=null){if(z.then){for(n.__u|=d?160:128;a&&a.nodeType==8&&a.nextSibling;)a=a.nextSibling;s!=null&&(s[s.indexOf(a)]=null),n.__e=a}else if(s!=null)for(C=s.length;C--;)cn(s[C])}else n.__e=t.__e;n.__k==null&&(n.__k=t.__k||[]),z.then||Wn(n),w.__e(z,n,t)}}else s==null&&n.__v==t.__v?(n.__k=t.__k,n.__e=t.__e):a=n.__e=yt(t.__e,n,t,r,o,s,c,d,u);return(h=w.diffed)&&h(n),128&n.__u?void 0:a}function Wn(e){e&&(e.__c&&(e.__c.__e=!0),e.__k&&e.__k.some(Wn))}function zn(e,n,t){for(var r=0;r<t.length;r++)un(t[r],t[++r],t[++r]);w.__c&&w.__c(n,e),e.some(function(o){try{e=o.__h,o.__h=[],e.some(function(s){s.call(o)})}catch(s){w.__e(s,o.__v)}})}function qn(e){return typeof e!="object"||e==null||e.__b>0?e:me(e)?e.map(qn):e.constructor!==void 0?null:H({},e)}function yt(e,n,t,r,o,s,c,a,d){var u,h,v,l,f,_,P,k=t.props||Ie,S=n.props,g=n.type;if(g=="svg"?o="http://www.w3.org/2000/svg":g=="math"?o="http://www.w3.org/1998/Math/MathML":o||(o="http://www.w3.org/1999/xhtml"),s!=null){for(u=0;u<s.length;u++)if((f=s[u])&&"setAttribute"in f==!!g&&(g?f.localName==g:f.nodeType==3)){e=f,s[u]=null;break}}if(e==null){if(g==null)return document.createTextNode(S);e=document.createElementNS(o,g,S.is&&S),a&&(w.__m&&w.__m(n,s),a=!1),s=null}if(g==null)k===S||a&&e.data==S||(e.data=S);else{if(s=g=="textarea"&&S.defaultValue!=null?null:s&&we.call(e.childNodes),!a&&s!=null)for(k={},u=0;u<e.attributes.length;u++)k[(f=e.attributes[u]).name]=f.value;for(u in k)f=k[u],u=="dangerouslySetInnerHTML"?v=f:u=="children"||u in S||u=="value"&&"defaultValue"in S||u=="checked"&&"defaultChecked"in S||Ce(e,u,null,f,o);for(u in S)f=S[u],u=="children"?l=f:u=="dangerouslySetInnerHTML"?h=f:u=="value"?_=f:u=="checked"?P=f:a&&typeof f!="function"||k[u]===f||Ce(e,u,f,k[u],o);if(h)a||v&&(h.__html==v.__html||h.__html==e.innerHTML)||(e.innerHTML=h.__html),n.__k=[];else if(v&&(e.innerHTML=""),Vn(n.type=="template"?e.content:e,me(l)?l:[l],n,t,r,g=="foreignObject"?"http://www.w3.org/1999/xhtml":o,s,c,s?s[0]:t.__k&&X(t,0),a,d),s!=null)for(u=s.length;u--;)cn(s[u]);a&&g!="textarea"||(u="value",g=="progress"&&_==null?e.removeAttribute("value"):_!=null&&(_!==e[u]||g=="progress"&&!_||g=="option"&&_!=k[u])&&Ce(e,u,_,k[u],o),u="checked",P!=null&&P!=e[u]&&Ce(e,u,P,k[u],o))}return e}function un(e,n,t){try{if(typeof e=="function"){var r=typeof e.__u=="function";r&&e.__u(),r&&n==null||(e.__u=e(n))}else e.current=n}catch(o){w.__e(o,t)}}function Jn(e,n,t){var r,o;if(w.unmount&&w.unmount(e),(r=e.ref)&&(r.current&&r.current!=e.__e||un(r,null,n)),(r=e.__c)!=null){if(r.componentWillUnmount)try{r.componentWillUnmount()}catch(s){w.__e(s,n)}r.base=r.__P=r.__n=null}if(r=e.__k)for(o=0;o<r.length;o++)r[o]&&Jn(r[o],n,t||typeof e.type!="function");t||cn(e.__e),e.__c=e.__=e.__e=void 0}function bt(e,n,t){return this.constructor(e,t)}function kt(e,n,t){var r,o,s,c;n==document&&(n=document.documentElement),w.__&&w.__(e,n),o=(r=!1)?null:n.__k,s=[],c=[],an(n,e=n.__k=J(N,null,[e]),o||Ie,Ie,n.namespaceURI,o?null:n.firstChild?we.call(n.childNodes):null,s,o?o.__e:n.firstChild,r,c),zn(s,e,c),e.props.children=null}function gn(e,n,t){var r,o,s,c,a=H({},e.props);for(s in e.type&&e.type.defaultProps&&(c=e.type.defaultProps),n)s=="key"?r=n[s]:s=="ref"?o=n[s]:a[s]=n[s]===void 0&&c!=null?c[s]:n[s];return arguments.length>2&&(a.children=arguments.length>3?we.call(arguments,2):t),ue(e.type,a,r||e.key,o||e.ref,null)}function Kn(e){function n(t){var r,o;return this.getChildContext||(r=new Set,(o={})[n.__c]=this,this.getChildContext=function(){return o},this.componentWillUnmount=function(){r=null},this.shouldComponentUpdate=function(s){this.props.value!=s.value&&r.forEach(function(c){c.__e=!0,Ze(c)})},this.sub=function(s){r.add(s);var c=s.componentWillUnmount;s.componentWillUnmount=function(){r&&r.delete(s),c&&c.call(s)}}),t.children}return n.__c="__cC"+On++,n.__=e,n.Provider=n.__l=(n.Consumer=function(t,r){return t.children(r)}).contextType=n,n}we=Le.slice,w={__e:function(e,n,t,r){for(var o,s,c;n=n.__;)if((o=n.__c)&&!o.__)try{if((s=o.constructor)&&s.getDerivedStateFromError!=null&&(o.setState(s.getDerivedStateFromError(e)),c=o.__d),o.componentDidCatch!=null&&(o.componentDidCatch(e,r||{}),c=o.__d),c)return o.__E=o}catch(a){e=a}throw e}},Rn=0,Tn=function(e){return e!=null&&e.constructor===void 0},de.prototype.setState=function(e,n){var t;t=this.__s!=null&&this.__s!=this.state?this.__s:this.__s=H({},this.state),typeof e=="function"&&(e=e(H({},t),this.props)),e&&H(t,e),e!=null&&this.__v&&(n&&this._sb.push(n),Ze(this))},de.prototype.forceUpdate=function(e){this.__v&&(this.__e=!0,e&&this.__h.push(e),Ze(this))},de.prototype.render=N,q=[],Bn=typeof Promise=="function"?Promise.prototype.then.bind(Promise.resolve()):setTimeout,Dn=function(e,n){return e.__v.__b-n.__v.__b},Ae.__r=0,qe=Math.random().toString(8),Ne="__d"+qe,ae="__a"+qe,Hn=/(PointerCapture)$|Capture$/i,ln=0,Qe=pn(!1),Xe=pn(!0),On=0;var St=0;function i(e,n,t,r,o,s){n||(n={});var c,a,d=n;if("ref"in d)for(a in d={},n)a=="ref"?c=n[a]:d[a]=n[a];var u={type:e,props:d,key:t,ref:c,__k:null,__:null,__b:0,__e:null,__c:null,constructor:void 0,__v:--St,__i:-1,__u:0,__source:o,__self:s};if(typeof e=="function"&&(c=e.defaultProps))for(a in c)d[a]===void 0&&(d[a]=c[a]);return w.vnode&&w.vnode(u),u}var Z,y,Je,wn,Re=0,Yn=[],x=w,mn=x.__b,yn=x.__r,bn=x.diffed,kn=x.__c,Sn=x.unmount,xn=x.__;function ye(e,n){x.__h&&x.__h(y,e,Re||n),Re=0;var t=y.__H||(y.__H={__:[],__h:[]});return e>=t.__.length&&t.__.push({}),t.__[e]}function A(e){return Re=1,dn(Xn,e)}function dn(e,n,t){var r=ye(Z++,2);if(r.t=e,!r.__c&&(r.__=[Xn(void 0,n),function(a){var d=r.__N?r.__N[0]:r.__[0],u=r.t(d,a);d!==u&&(r.__N=[u,r.__[1]],r.__c.setState({}))}],r.__c=y,!y.__f)){var o=function(a,d,u){if(!r.__c.__H)return!0;var h=!1,v=r.__c.props!==a;if(r.__c.__H.__.some(function(f){if(f.__N){h=!0;var _=f.__[0];f.__=f.__N,f.__N=void 0,_!==f.__[0]&&(v=!0)}}),s){var l=s.call(this,a,d,u);return h?l||v:l}return!h||v};y.__f=!0;var s=y.shouldComponentUpdate,c=y.componentWillUpdate;y.componentWillUpdate=function(a,d,u){if(this.__e){var h=s;s=void 0,o(a,d,u),s=h}c&&c.call(this,a,d,u)},y.shouldComponentUpdate=o}return r.__N||r.__}function F(e,n){var t=ye(Z++,3);!x.__s&&hn(t.__H,n)&&(t.__=e,t.u=n,y.__H.__h.push(t))}function Gn(e,n){var t=ye(Z++,4);!x.__s&&hn(t.__H,n)&&(t.__=e,t.u=n,y.__h.push(t))}function D(e){return Re=5,K(function(){return{current:e}},[])}function K(e,n){var t=ye(Z++,7);return hn(t.__H,n)&&(t.__=e(),t.__H=n,t.__h=e),t.__}function Qn(e){var n=y.context[e.__c],t=ye(Z++,9);return t.c=e,n?(t.__==null&&(t.__=!0,n.sub(y)),n.props.value):e.__}function xt(){for(var e;e=Yn.shift();){var n=e.__H;if(e.__P&&n)try{n.__h.some(Ee),n.__h.some(en),n.__h=[]}catch(t){n.__h=[],x.__e(t,e.__v)}}}x.__b=function(e){y=null,mn&&mn(e)},x.__=function(e,n){e&&n.__k&&n.__k.__m&&(e.__m=n.__k.__m),xn&&xn(e,n)},x.__r=function(e){yn&&yn(e),Z=0;var n=(y=e.__c).__H;n&&(Je===y?(n.__h=[],y.__h=[],n.__.some(function(t){t.__N&&(t.__=t.__N),t.u=t.__N=void 0})):(n.__h.some(Ee),n.__h.some(en),n.__h=[],Z=0)),Je=y},x.diffed=function(e){bn&&bn(e);var n=e.__c;n&&n.__H&&(n.__H.__h.length&&(Yn.push(n)!==1&&wn===x.requestAnimationFrame||((wn=x.requestAnimationFrame)||Ct)(xt)),n.__H.__.some(function(t){t.u&&(t.__H=t.u,t.u=void 0)})),Je=y=null},x.__c=function(e,n){n.some(function(t){try{t.__h.some(Ee),t.__h=t.__h.filter(function(r){return!r.__||en(r)})}catch(r){n.some(function(o){o.__h&&(o.__h=[])}),n=[],x.__e(r,t.__v)}}),kn&&kn(e,n)},x.unmount=function(e){Sn&&Sn(e);var n,t=e.__c;t&&t.__H&&(t.__H.__.some(function(r){try{Ee(r)}catch(o){n=o}}),t.__H=void 0,n&&x.__e(n,t.__v))};var Cn=typeof requestAnimationFrame=="function";function Ct(e){var n,t=function(){clearTimeout(r),Cn&&cancelAnimationFrame(n),setTimeout(e)},r=setTimeout(t,35);Cn&&(n=requestAnimationFrame(t))}function Ee(e){var n=y,t=e.__c;typeof t=="function"&&(e.__c=void 0,t()),y=n}function en(e){var n=y;e.__c=e.__(),y=n}function hn(e,n){return!e||e.length!==n.length||n.some(function(t,r){return t!==e[r]})}function Xn(e,n){return typeof n=="function"?n(e):n}let re,ce;function $t(e){return!ce||(typeof ce=="string"?e.startsWith(ce):ce.test(e))}function Pt(e,n){let t="";if(re=void 0,n&&n.type==="click"){if(n.ctrlKey||n.metaKey||n.altKey||n.shiftKey||n.button!==0)return e;const r=n.composedPath().find(s=>s.nodeName=="A"&&s.href),o=r&&r.getAttribute("href");if(!r||r.origin!=location.origin||/^#/.test(o)||!/^(_?self)?$/i.test(r.target)||!$t(o)||r.download)return e;re=!0,n.preventDefault(),t=r.href.replace(location.origin,"")}else n&&n.url?(re=!n.replace,t=n.url):t=location.pathname+location.search;return re===!0?history.pushState(null,"",t):re===!1&&history.replaceState(null,"",t),t}const Mt=(e,n,t={})=>{e=e.split("/").filter(Boolean),n=(n||"").split("/").filter(Boolean),t.params||(t.params={});for(let r=0,o,s;r<Math.max(e.length,n.length);r++){let[,c,a,d]=(n[r]||"").match(/^(:?)(.*?)([+*?]?)$/);if(o=e[r],!(!c&&a==o)){if(!c&&o&&d=="*"){t.rest="/"+e.slice(r).join("/");break}if(!c||!o&&d!="?"&&d!="*")return;if(s=d=="+"||d=="*",s?o=e.slice(r).map(decodeURIComponent).join("/")||void 0:o&&(o=decodeURIComponent(o)),t.params[a]=o,a in t||(t[a]=o),s)break}}return t};function be(e){const[n,t]=dn(Pt,e.url||location.pathname+location.search);e.scope&&(ce=e.scope);const r=re===!0,o=K(()=>{const s=new URL(n,location.origin),c=s.pathname.replace(/\/+$/g,"")||"/";return{url:n,path:c,query:Object.fromEntries(s.searchParams),route:(a,d)=>t({url:a,replace:d}),back:()=>{history.back()},forward:()=>{history.forward()},wasPush:r}},[n]);return Gn(()=>(addEventListener("click",t),addEventListener("popstate",t),()=>{removeEventListener("click",t),removeEventListener("popstate",t)}),[]),J(be.ctx.Provider,{value:o},e.children)}const Nt=Promise.resolve();function Zn(e){const[n,t]=dn(C=>C+1,0),{url:r,query:o,wasPush:s,path:c}=Ue();if(!r)throw new Error("preact-iso's <Router> must be used within a <LocationProvider>, see: https://github.com/preactjs/preact-iso#locationprovider");const{rest:a=c,params:d={}}=Qn($n),u=D(!1),h=D(c),v=D(1),l=D(),f=D(),_=D(),P=D(!1),k=D();k.current=!1;let S,g,I;Fn(e.children).some(C=>{if(Mt(a,C.props.path,I={...C.props,path:a,query:o,params:Object.assign({},d),rest:""}))return S=gn(C,I);C.props.default&&(g=gn(C,I))});let B=S||g;const U=l.current&&l.current.__u&$e&&l.current.__u&Pe,G=l.current&&l.current.__h,xe=K(()=>{f.current=l.current,l.current=J($n.Provider,{value:I},B);const C=f.current&&f.current.props.children;return!C||!B||B.type!==C.type||B.props.component!==C.props.component?(v.current++,!0):!1},[r,JSON.stringify(I)]);U?(l.current.__u|=$e,l.current.__u|=Pe):G&&(l.current.__h=!0);const te=f.current;return f.current=null,this.__c=(C,L)=>{k.current=!0,f.current=te,e.onLoadStart&&e.onLoadStart(r),u.current=!0;let z=v.current;C.then(()=>{z===v.current&&(f.current=null,l.current&&(L.__h&&(l.current.__h=L.__h),L.__u&Pe&&(l.current.__u|=Pe),L.__u&$e&&(l.current.__u|=$e)),Nt.then(t))})},Gn(()=>{const C=this.__v&&this.__v.__e;if(k.current){!P.current&&!_.current&&(_.current=C);return}!P.current&&_.current&&(_.current!==C&&_.current.remove(),_.current=null),P.current=!0,h.current!==c&&(s&&scrollTo(0,0),e.onRouteChange&&e.onRouteChange(r),h.current=c),e.onLoadEnd&&u.current&&e.onLoadEnd(r),u.current=!1},[c,s,n]),xe?[J(Ke,{r:l,key:v.current}),J(Ke,{r:f,key:v.current-1})]:J(Ke,{r:l,key:v.current})}const $e=32,Pe=128,Ke=({r:e})=>e.current;Zn.Provider=be;be.ctx=Kn({});const $n=Kn({}),ie=e=>J(e.component,e),Ue=()=>Qn(be.ctx),Et=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-shield-check"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  <path d="m9 12 2 2 4-4" />
</svg>
`,It=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-shield-alert"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  <path d="M12 8v4" />
  <path d="M12 16h.01" />
</svg>
`,Lt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-loader-circle"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
</svg>
`,At=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-arrow-right"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M5 12h14" />
  <path d="m12 5 7 7-7 7" />
</svg>
`,Rt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-globe"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
  <path d="M2 12h20" />
</svg>
`,Tt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-map-pin"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
  <circle cx="12" cy="10" r="3" />
</svg>
`,Bt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-history"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
  <path d="M3 3v5h5" />
  <path d="M12 7v5l4 2" />
</svg>
`,Dt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-settings"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
  <circle cx="12" cy="12" r="3" />
</svg>
`,Ht=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-house"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
  <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
</svg>
`,Ot=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-check"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 6 9 17l-5-5" />
</svg>
`,Ut=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-x"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M18 6 6 18" />
  <path d="m6 6 12 12" />
</svg>
`,Vt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-triangle-alert"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
  <path d="M12 9v4" />
  <path d="M12 17h.01" />
</svg>
`,jt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-info"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="M12 16v-4" />
  <path d="M12 8h.01" />
</svg>
`,Ft=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-chevron-right"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m9 18 6-6-6-6" />
</svg>
`,Wt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-search"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="11" cy="11" r="8" />
  <path d="m21 21-4.3-4.3" />
</svg>
`,zt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-star"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
</svg>
`,qt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-clock"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <polyline points="12 6 12 12 16 14" />
</svg>
`,Jt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-bell"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
</svg>
`,Kt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-bell-off"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5" />
  <path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7" />
  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  <path d="m2 2 20 20" />
</svg>
`,Yt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-log-out"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
  <polyline points="16 17 21 12 16 7" />
  <line x1="21" x2="9" y1="12" y2="12" />
</svg>
`,Gt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-refresh-cw"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
  <path d="M21 3v5h-5" />
  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
  <path d="M8 16H3v5" />
</svg>
`,Qt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-rotate-ccw"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
  <path d="M3 3v5h5" />
</svg>
`,Xt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-server"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />
  <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />
  <line x1="6" x2="6.01" y1="6" y2="6" />
  <line x1="6" x2="6.01" y1="18" y2="18" />
</svg>
`,Zt=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-circle"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
</svg>
`,ei=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-ban"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="m4.9 4.9 14.2 14.2" />
</svg>
`,ni=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-lock"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
</svg>
`,ti=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-undo-2"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M9 14 4 9l5-5" />
  <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
</svg>
`,ii=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-power"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 2v10" />
  <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
</svg>
`,ri=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-octagon-alert"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 16h.01" />
  <path d="M12 8v4" />
  <path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z" />
</svg>
`,si=`<!-- @license lucide-static v0.460.0 - ISC -->
<svg
  class="lucide lucide-circle-check"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="m9 12 2 2 4-4" />
</svg>
`,oi={"shield-check":Et,"shield-alert":It,"loader-circle":Lt,"arrow-right":At,globe:Rt,"map-pin":Tt,history:Bt,settings:Dt,house:Ht,check:Ot,x:Ut,"triangle-alert":Vt,info:jt,"chevron-right":Ft,search:Wt,star:zt,clock:qt,bell:Jt,"bell-off":Kt,"log-out":Yt,"refresh-cw":Gt,"rotate-ccw":Qt,server:Xt,circle:Zt,ban:ei,lock:ni,"undo-2":ti,power:ii,"octagon-alert":ri,"circle-check":si},Ye={};function li(e){if(!Ye[e]){const n=oi[e];Ye[e]=n.slice(n.indexOf(">",n.indexOf("<svg"))+1,n.lastIndexOf("</svg>"))}return Ye[e]}function p({name:e,class:n,label:t}){return i("svg",{class:n,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":t?void 0:"true",role:t?"img":void 0,"aria-label":t,dangerouslySetInnerHTML:{__html:li(e)}})}class nn extends Error{constructor(n,t){super(t),this.status=n}}async function $(e,n){const t={credentials:"same-origin",cache:"no-store"};n!==void 0&&(t.method="POST",t.headers={"Content-Type":"application/json"},t.body=JSON.stringify(n));let r;try{r=await fetch(e,t)}catch{throw new nn(0,"Can't reach the app. Check that this device is on the tailnet.")}let o=null;try{o=await r.json()}catch{o=null}if(!r.ok)throw new nn(r.status,o&&o.error||`Request failed (${r.status})`);return o}const ci=e=>`/static/flags/${e||"xx"}.svg`,et=e=>`/static/icons/${e}`;var ai=Symbol.for("preact-signals");function Ve(){if(V>1)V--;else{var e,n=!1;for((function(){var o=Be;for(Be=void 0;o!==void 0;){var s=o.S;if(s.v===o.v)for(var c=s.t;c!==void 0;c=c.x)c.i===o.i&&(c.i=s.i);o=o.o}})();fe!==void 0;){var t=fe;for(fe=void 0,Te++;t!==void 0;){var r=t.u;if(t.u=void 0,t.f&=-3,!(8&t.f)&&tt(t))try{t.c()}catch(o){n||(e=o,n=!0)}t=r}}if(Te=0,V--,n)throw e}}function ui(e){if(V>0)return e();tn=++di,V++;try{return e()}finally{Ve()}}var he,m=void 0;function je(e){var n=m,t=he;m=void 0,he=void 0;try{return e()}finally{m=n,he=t}}var fe=void 0,V=0,Te=0,di=0,tn=0,Be=void 0,De=0;function nt(e){if(m!==void 0){var n=e.n;if(n===void 0||n.t!==m)return n={i:0,S:e,p:m.s,n:void 0,t:m,e:void 0,x:void 0,r:n},m.s!==void 0&&(m.s.n=n),m.s=n,e.n=n,32&m.f&&e.S(n),n;if(n.i===-1)return n.i=0,n.n!==void 0&&(n.n.p=n.p,n.p!==void 0&&(n.p.n=n.n),n.p=m.s,n.n=void 0,m.s.n=n,m.s=n),n}}function E(e,n){this.v=e,this.i=0,this.n=void 0,this.t=void 0,this.l=0,this.W=n?.watched,this.Z=n?.unwatched,this.name=n?.name}E.prototype.brand=ai;E.prototype.h=function(){return!0};E.prototype.S=function(e){var n=this,t=this.t;t!==e&&e.e===void 0&&(e.x=t,this.t=e,t!==void 0?t.e=e:je(function(){var r;(r=n.W)==null||r.call(n)}))};E.prototype.U=function(e){var n=this;if(this.t!==void 0){var t=e.e,r=e.x;t!==void 0&&(t.x=r,e.e=void 0),r!==void 0&&(r.e=t,e.x=void 0),e===this.t&&(this.t=r,r===void 0&&je(function(){var o;(o=n.Z)==null||o.call(n)}))}};E.prototype.subscribe=function(e){var n=this;return ke(function(){var t=n.value;je(function(){return e(t)})},{name:"sub"})};E.prototype.valueOf=function(){return this.value};E.prototype.toString=function(){return this.value+""};E.prototype.toJSON=function(){return this.value};E.prototype.peek=function(){var e=this;return je(function(){return e.value})};Object.defineProperty(E.prototype,"value",{get:function(){var e=nt(this);return e!==void 0&&(e.i=this.i),this.v},set:function(e){if(e!==this.v){if(Te>100)throw new Error("Cycle detected");(function(t){V!==0&&Te===0&&t.l!==tn&&(t.l=tn,Be={S:t,v:t.v,i:t.i,o:Be})})(this),this.v=e,this.i++,De++,V++;try{for(var n=this.t;n!==void 0;n=n.x)n.t.N()}finally{Ve()}}}});function R(e,n){return new E(e,n)}function tt(e){for(var n=e.s;n!==void 0;n=n.n)if(n.S.i!==n.i||!n.S.h()||n.S.i!==n.i)return!0;return!1}function it(e){for(var n=e.s;n!==void 0;n=n.n){var t=n.S.n;if(t!==void 0&&(n.r=t),n.S.n=n,n.i=-1,n.n===void 0){e.s=n;break}}}function rt(e){for(var n=e.s,t=void 0;n!==void 0;){var r=n.p;n.i===-1?(n.S.U(n),r!==void 0&&(r.n=n.n),n.n!==void 0&&(n.n.p=r)):t=n,n.S.n=n.r,n.r!==void 0&&(n.r=void 0),n=r}e.s=t}function ne(e,n){E.call(this,void 0,n),this.x=e,this.s=void 0,this.g=De-1,this.f=4}ne.prototype=new E;ne.prototype.h=function(){if(this.f&=-3,1&this.f)return!1;if((36&this.f)==32||(this.f&=-5,this.g===De))return!0;if(this.g=De,this.f|=1,this.i>0&&!tt(this))return this.f&=-2,!0;var e=m;try{it(this),m=this;var n=this.x();(16&this.f||this.v!==n||this.i===0)&&(this.v=n,this.f&=-17,this.i++)}catch(t){this.v=t,this.f|=16,this.i++}return m=e,rt(this),this.f&=-2,!0};ne.prototype.S=function(e){if(this.t===void 0){this.f|=36;for(var n=this.s;n!==void 0;n=n.n)n.S.S(n)}E.prototype.S.call(this,e)};ne.prototype.U=function(e){if(this.t!==void 0&&(E.prototype.U.call(this,e),this.t===void 0)){this.f&=-33;for(var n=this.s;n!==void 0;n=n.n)n.S.U(n)}};ne.prototype.N=function(){if(!(2&this.f)){this.f|=6;for(var e=this.t;e!==void 0;e=e.x)e.t.N()}};Object.defineProperty(ne.prototype,"value",{get:function(){if(1&this.f)throw new Error("Cycle detected");var e=nt(this);if(this.h(),e!==void 0&&(e.i=this.i),16&this.f)throw this.v;return this.v}});function rn(e,n){return new ne(e,n)}function st(e){var n=e.j;if(e.j=void 0,typeof n=="function"){V++;var t=m;m=void 0;try{n()}catch(r){throw e.f&=-2,e.f|=8,fn(e),r}finally{m=t,Ve()}}}function fn(e){for(var n=e.s;n!==void 0;n=n.n)n.S.U(n);e.x=void 0,e.s=void 0,st(e)}function hi(e){if(m!==this)throw new Error("Out-of-order effect");rt(this),m=e,this.f&=-2;try{8&this.f&&fn(this)}finally{Ve()}}function oe(e,n){this.x=e,this.j=void 0,this.s=void 0,this.u=void 0,this.f=32,this.name=n?.name,he&&he.push(this)}oe.prototype.c=function(){var e=this.S();try{if(8&this.f||this.x===void 0)return;var n=this.x();typeof n=="function"&&(this.j=n)}finally{e()}};oe.prototype.S=function(){if(1&this.f)throw new Error("Cycle detected");this.f|=1,this.f&=-9,st(this),it(this),V++;var e=m;return m=this,hi.bind(this,e)};oe.prototype.N=function(){2&this.f||(this.f|=2,this.u=fe,fe=this)};oe.prototype.d=function(){this.f|=8,1&this.f||fn(this)};oe.prototype.dispose=function(){this.d()};function ke(e,n){var t=new oe(e,n);try{t.c()}catch(o){throw t.d(),o}var r=t.d.bind(t);return r[Symbol.dispose]=r,r}var ot,Me,fi=typeof window<"u"&&!!window.__PREACT_SIGNALS_DEVTOOLS__,lt=[];ke(function(){ot=this.N})();function le(e,n){w[e]=n.bind(null,w[e]||function(){})}function pe(e){if(Me){var n=Me;Me=void 0,n()}Me=e&&e.S()}function ct(e){var n=this,t=e.data,r=at(t);r.name="ReactiveDom",r.value=t;var o=K(function(){for(var a=n,d=n.__v;d=d.__;)if(d.__c){d.__c.__$f|=4;break}var u=rn(function(){var f=r.value.value;return f===0?0:f===!0?"":f||""}),h=rn(function(){return!Array.isArray(u.value)&&!Tn(u.value)}),v=ke(function(){if(this.N=ut,h.value){var f=u.value;a.__v&&a.__v.__e&&a.__v.__e.nodeType===3&&(a.__v.__e.data=f)}}),l=n.__$u.d;return n.__$u.d=function(){v(),l.call(this)},[h,u]},[]),s=o[0],c=o[1];return s.value?c.peek():c.value}ct.displayName="ReactiveTextNode";Object.defineProperties(E.prototype,{constructor:{configurable:!0,value:J(N,null).constructor},type:{configurable:!0,value:ct},props:{configurable:!0,get:function(){var e=this;return{data:{get value(){return e.value}}}}},__b:{configurable:!0,value:1}});le("__b",function(e,n){if(pe(),typeof n.type=="string"){var t,r=n.props;for(var o in r)if(o!=="children"){var s=r[o];s instanceof E&&(t||(n.__np=t={}),t[o]=s,r[o]=s.peek())}}e(n)});le("__r",function(e,n){if(e(n),n.type!==N){pe();var t,r=n.__c;r&&(r.__$f&=-2,(t=r.__$u)===void 0&&(r.__$u=t=(function(o,s){var c;return ke(function(){c=this},{name:s}),c.c=o,c})((function(o){return function(){var s;fi&&((s=this.y)==null||s.call(this)),o.__$f|=1,o.setState({})}})(r),typeof n.type=="function"?n.type.displayName||n.type.name:""))),pe(t)}});le("__e",function(e,n,t,r){pe(),e(n,t,r)});le("diffed",function(e,n){pe();var t;if(typeof n.type=="string"&&(t=n.__e)){var r=n.__np,o=n.props,s=t.U;if(s)for(var c in s){var a=s[c];a===void 0||r&&c in r||(a.d(),s[c]=void 0)}if(r){s||(s={},t.U=s);for(var d in r){var u=s[d],h=r[d];u===void 0?(u=vi(t,d,h,o),s[d]=u):u.o(h,o)}}}e(n)});function vi(e,n,t,r){var o=n in e&&e.ownerSVGElement===void 0,s=R(t);return{o:function(c,a){s.value=c,r=a},d:ke(function(){this.N=ut;var c=s.value.value;r[n]!==c&&(r[n]=c,o?e[n]=c:c!=null&&(c!==!1||n[4]==="-")?e.setAttribute(n,c):e.removeAttribute(n))})}}le("unmount",function(e,n){if(typeof n.type=="string"){var t=n.__e;if(t){var r=t.U;if(r){t.U=void 0;for(var o in r){var s=r[o];s&&s.d()}}}var c=n.__np;if(c){var a=n.props;for(var d in c)a[d]=c[d]}n.__np=void 0}else{var u=n.__c;if(u){u.__$f|=8;var h=u.__$u;h&&(u.__$u=void 0,h.d())}}e(n)});le("__h",function(e,n,t,r){r<3&&(n.__$f|=2),e(n,t,r)});de.prototype.shouldComponentUpdate=function(e,n){if(this.__R)return!0;var t=this.__$u,r=t&&t.s!==void 0;for(var o in n)return!0;if(this.__f||typeof this.u=="boolean"&&this.u===!0){var s=2&this.__$f;if(!(r||s||4&this.__$f)||1&this.__$f)return!0}else if(!(r||4&this.__$f)||3&this.__$f)return!0;for(var c in e)if(c!=="__source"&&e[c]!==this.props[c])return!0;for(var a in this.props)if(!(a in e))return!0;return!1};function at(e,n){return K(function(){return R(e,n)},[])}var _i=function(e){queueMicrotask(function(){queueMicrotask(e)})};function pi(){ui(function(){for(var e;e=lt.shift();)ot.call(e)})}function ut(){lt.push(this)===1&&(w.requestAnimationFrame||_i)(pi)}const O=R(null),T=R(null),He=R(null),Y=R(null),ve=R(null),ge=R([]),b=R(null),j=R([]),sn=R(!1),gi=R(null),M=rn(()=>!!T.value?.busy||!!b.value&&b.value.result==="running");function Fe(e){e instanceof nn&&e.status===401&&(O.value=!1)}async function wi(){try{const e=await $("/api/session");O.value=e.authenticated}catch{O.value=!1}}async function mi(e){await $("/api/login",{password:e}),O.value=!0}async function yi(){await $("/api/logout",{}).catch(()=>{}),O.value=!1,T.value=null}async function ee(){sn.value=!0;try{const e=await $("/api/status");T.value=e,He.value=null,e.job&&(!b.value||b.value.id!==e.job.id||e.job.result!=="running")&&((!b.value||b.value.id!==e.job.id)&&(j.value=[]),b.value=e.job),e.busy&&We()}catch(e){Fe(e),He.value=e instanceof Error?e.message:"Status unavailable"}finally{sn.value=!1}}async function bi(){try{Y.value=await $("/api/countries"),ve.value=null}catch(e){Fe(e),ve.value=e instanceof Error?e.message:"Locations unavailable"}}async function Se(){try{ge.value=(await $("/api/history")).history}catch(e){Fe(e)}}async function ki(e){const n=await $("/api/switch",{country:e});b.value=n.job,j.value=[],gi.value=null,We()}async function Si(){const e=await $("/api/restore-last",{});b.value=e.job,j.value=[],We()}async function xi(){await $("/api/interrupted/dismiss",{}),await ee()}let _e=null,se=null;function dt(e){b.value=e,ht(),ee(),Se()}function We(){if(!(_e||se))if("EventSource"in window){const e=new EventSource("/api/events");_e=e;const n=new Set;e.addEventListener("step",t=>{const r=JSON.parse(t.data),o=`${r.ts}|${r.message}`;n.has(o)||(n.add(o),j.value=[...j.value,r],b.value&&r.phase&&(b.value={...b.value,phase:r.phase}),r.deadline&&b.value&&(b.value={...b.value,verify_deadline:r.deadline}))}),e.addEventListener("done",t=>dt(JSON.parse(t.data))),e.onerror=()=>{e.close(),_e=null,Pn()}}else Pn()}function Pn(){let e=j.value.length;const n=async()=>{try{const t=await $(`/api/job?since=${e}`);if(t.job&&(t.events.length&&(j.value=[...j.value,...t.events]),e=t.next,b.value=t.job,t.job.result!=="running")){dt(t.job);return}}catch(t){Fe(t)}se=window.setTimeout(n,1500)};se=window.setTimeout(n,0)}function ht(){_e?.close(),_e=null,se&&window.clearTimeout(se),se=null}document.addEventListener("visibilitychange",()=>{document.visibilityState==="visible"&&O.value&&(ee(),M.value&&(ht(),We()))});const Mn=[{href:"/",label:"Home",icon:"house"},{href:"/locations",label:"Locations",icon:"globe"},{href:"/activity",label:"Activity",icon:"history"},{href:"/settings",label:"Settings",icon:"settings"}];function Nn(e,n){return n==="/"?e==="/"||e==="/switch":e.startsWith(n)}function Ci({children:e}){const{path:n}=Ue();return i("div",{class:"shell",children:[i("nav",{class:"sidebar","aria-label":"Main",children:[i("div",{class:"brand",children:[i("img",{src:et("icon-192.png"),alt:"",width:32,height:32}),"VPN Switcher"]}),Mn.map(t=>i("a",{class:"side-link",href:t.href,"aria-current":Nn(n,t.href)?"page":void 0,children:[i(p,{name:t.icon}),t.label,t.href==="/"&&M.value&&i(p,{name:"loader-circle",class:"spin",label:"Switching"})]})),i("p",{class:"side-foot",children:["Version ",T.value?.version??"…"]})]}),i("main",{class:"main",id:"main",children:e}),i("nav",{class:"tabbar","aria-label":"Main",children:Mn.map(t=>i("a",{class:"tab",href:t.href,"aria-current":Nn(n,t.href)?"page":void 0,children:[i(p,{name:t.href==="/"&&M.value?"loader-circle":t.icon,class:t.href==="/"&&M.value?"spin":void 0}),t.label]}))})]})}function W({code:e,size:n="m",label:t}){return i("span",{class:`flag flag-${n}`,children:i("img",{src:ci(e),alt:t?`Flag of ${t}`:"",width:72,height:72,loading:"lazy",decoding:"async"})})}const Q=R(null);function $i(){const e=Q.value,{route:n}=Ue(),[t,r]=A(null),[o,s]=A(!1),c=D(null);if(F(()=>{if(!e)return;r(null),s(!1),c.current?.focus();const l=f=>f.key==="Escape"&&(Q.value=null);return document.addEventListener("keydown",l),()=>document.removeEventListener("keydown",l)},[e]),!e)return null;const d=(Y.value?.countries??[]).find(l=>l.name===e),u=T.value?.configured_country??null,h=T.value?.configured_code??null;async function v(){s(!0),r(null);try{await ki(e),Q.value=null,n("/switch")}catch(l){r(l instanceof Error?l.message:"Could not start the switch."),s(!1)}}return i(N,{children:[i("div",{class:"scrim",onClick:()=>Q.value=null}),i("div",{class:"sheet",role:"dialog","aria-modal":"true","aria-labelledby":"confirm-title",children:[i("div",{class:"sheet-grip"}),i("h2",{id:"confirm-title",children:["Switch to ",e,"?"]}),i("div",{class:"trip","aria-label":`From ${u??"unknown"} to ${e}`,children:[i(W,{code:h,size:"m"}),i("span",{class:"trip-arrow",children:i(p,{name:"arrow-right"})}),i(W,{code:d?.code,size:"m"}),i("div",{children:[i("div",{class:"row-sub",children:["From ",u??"unknown"]}),i("div",{class:"row-title",children:["To ",e]})]})]}),i("div",{class:"notes",children:[i("p",{class:"note",children:[i(p,{name:"power"}),"The VPN stack restarts. Internet through the exit node drops for about 30 seconds."]}),i("p",{class:"note",children:[i(p,{name:"shield-check"}),"Everything is checked afterwards. If a check fails, it goes back to ",u??"the previous location"," automatically."]}),d?.virtual&&i("p",{class:"note warn",children:[i(p,{name:"map-pin"}),e," is a virtual location. The server is in another country; some sites may show that country."]})]}),t&&i("p",{class:"banner err",role:"alert",children:[i(p,{name:"octagon-alert"}),t]}),i("div",{class:"sheet-actions",children:[i("button",{ref:c,class:"btn btn-secondary",onClick:()=>Q.value=null,children:"Cancel"}),i("button",{class:"btn btn-primary",onClick:v,disabled:o,children:[o?i(p,{name:"loader-circle",class:"spin"}):null,"Switch to ",e]})]})]})]})}const Pi={idle:"Idle (normal speed, all checks pass)",slow:"Slow switch (watch the stages)",success:"Success",virtual:"Virtual success (pick India)",fail:"Failure, then rollback",rollback_failed:"Rollback failed"};function Mi(){const[e,n]=A(null),[t,r]=A(!1);if(F(()=>{$("/api/dev/scenario").then(n).catch(()=>n(null))},[]),!e)return null;async function o(s){await $("/api/dev/scenario",{name:s}),n({...e,scenario:s}),r(!1),ee(),Se()}return i(N,{children:[i("button",{class:"dev-fab",onClick:()=>r(!0),children:["Scenario: ",e.scenario]}),t&&i(N,{children:[i("div",{class:"scrim",onClick:()=>r(!1)}),i("div",{class:"sheet",role:"dialog","aria-modal":"true","aria-labelledby":"dev-title",children:[i("div",{class:"sheet-grip"}),i("h2",{id:"dev-title",children:"Prototype scenario"}),i("p",{class:"muted",children:"Fake stack only. Sets how the next switch behaves."}),i("div",{class:"dev-grid",children:e.scenarios.map(s=>i("button",{class:`btn ${s===e.scenario?"btn-primary":"btn-secondary"} btn-block`,onClick:()=>o(s),children:Pi[s]??s}))})]})]})]})}function Oe(e){return new Date(e*1e3).toLocaleTimeString(void 0,{hour:"numeric",minute:"2-digit"})}function Ni(e){const n=new Date(e*1e3),t=new Date,r=new Date;return r.setDate(t.getDate()-1),n.toDateString()===t.toDateString()?"Today":n.toDateString()===r.toDateString()?"Yesterday":n.toLocaleDateString(void 0,{weekday:"long",day:"numeric",month:"long"})}function on(e){const n=Math.max(0,Math.round(e));return`${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`}function ft(e){const n=Math.max(0,Math.round(e));return n<60?`${n} s`:`${Math.floor(n/60)} min ${n%60} s`}function Ei(e){return e==null?"unknown":e.toLocaleString()}function Ii(e){const n=at(0),t=D(null);return F(()=>{const r=c=>{t.current=window.scrollY<=0?c.touches[0].clientY:null},o=c=>{t.current!=null&&(n.value=Math.max(0,Math.min(90,(c.touches[0].clientY-t.current)*.5)))},s=()=>{n.value>=64&&e(),n.value=0,t.current=null};return window.addEventListener("touchstart",r,{passive:!0}),window.addEventListener("touchmove",o,{passive:!0}),window.addEventListener("touchend",s),()=>{window.removeEventListener("touchstart",r),window.removeEventListener("touchmove",o),window.removeEventListener("touchend",s)}},[]),n}function En(){const e=Ii(()=>ee()),n=T.value,t=Y.value?.countries??[],r=v=>t.find(l=>l.name===v)?.code??null,o=n?.containers?Object.entries(n.containers):[],s=o.filter(([,v])=>v.startsWith("running")&&!v.includes("unhealthy")).length,c=n?.vpn_status==="running",a=n?.adblock,d=o.length>0&&s===o.length,u=!!n&&c&&d&&!!n.exit?.ip&&!M.value,h=!!n&&n.exit_matches===!1;return i("section",{class:"screen","aria-labelledby":"home-title",children:[i("div",{class:"ptr",style:{height:`${e.value}px`},"aria-hidden":"true",children:e.value>=64?"Release to refresh":"Pull to refresh"}),i("div",{class:"screen-head",children:[i("h1",{class:"screen-title",id:"home-title",children:"VPN exit"}),i("button",{class:"icon-btn",onClick:()=>ee(),"aria-label":"Refresh status",children:i(p,{name:"refresh-cw",class:sn.value?"spin":void 0})})]}),He.value&&i("div",{class:"banner err",role:"alert",children:[i(p,{name:"octagon-alert"}),i("div",{children:He.value})]}),n?.interrupted&&!M.value&&i("div",{class:"banner warn",role:"alert",children:[i(p,{name:"triangle-alert"}),i("div",{children:[i("strong",{children:"A switch was interrupted"})," (the app restarted mid-switch",n.interrupted.to_country?` while going to ${n.interrupted.to_country}`:"","). The settings may be half-applied.",i("div",{class:"actions",children:[i("button",{class:"btn btn-primary",onClick:()=>Si(),children:"Restore last backup"}),i("button",{class:"btn btn-secondary",onClick:()=>xi(),children:"It's fine, dismiss"})]})]})]}),n?.force_fail&&i("div",{class:"banner warn",children:[i(p,{name:"triangle-alert"}),i("div",{children:[i("strong",{children:"Test mode is on."})," Every switch will be forced to fail and roll back."]})]}),n?.config_problems?.length?i("div",{class:"banner err",children:[i(p,{name:"octagon-alert"}),i("div",{children:[i("strong",{children:"Setup problem:"})," ",n.config_problems.join("; ")]})]}):null,M.value&&b.value&&i("a",{class:"banner info",href:"/switch",children:[i(p,{name:"loader-circle",class:"spin"}),i("div",{children:[i("strong",{children:["Switching to ",b.value.to_country]}),i("div",{children:"Tap to see progress"})]})]}),i("article",{class:"card hero","aria-live":"polite",children:[i("div",{class:"hero-top",children:[i(W,{code:n?.configured_code,size:"l",label:n?.configured_country??void 0}),i("div",{children:[i("div",{class:"hero-country",children:n?.configured_country??(n?"Unknown":"Loading…")}),i("div",{class:"hero-state",children:[n?M.value?i("span",{class:"pill prog",children:[i(p,{name:"loader-circle",class:"spin"}),"Switching"]}):u?i("span",{class:"pill ok",children:[i(p,{name:"shield-check"}),"Connected"]}):i("span",{class:"pill err",children:[i(p,{name:"shield-alert"}),"Needs attention"]}):null,n?.configured_virtual&&i("a",{class:"tag",href:"#virtual-note",children:[i(p,{name:"map-pin"}),"Virtual"]})]})]})]}),i("div",{class:"route","aria-label":`Route: Home to ${n?.configured_country??"exit"}`,children:i("div",{class:"route-line",children:[i("span",{children:"Home"}),i("span",{class:`route-track${M.value?" busy":""}${n&&!u&&!M.value?" bad":""}`}),i("span",{children:n?.configured_country??"Exit"})]})}),i("p",{class:"exit-ip",children:[i("span",{class:"muted",children:"Exit IP "}),i("span",{class:"mono",children:n?.exit?.ip??"unknown"})]}),i("div",{class:"facts",children:[i("div",{class:`fact ${c?"ok":"err"}`,children:[i(p,{name:c?"circle-check":"octagon-alert"}),i("div",{children:["VPN tunnel ",c?"connected":n?.vpn_status?n.vpn_status:"status unknown"]})]}),h&&i("div",{class:"fact warn",id:"virtual-note",children:[i(p,{name:"map-pin"}),i("div",{children:["Location databases place this IP in ",n.exit.country,".",n?.configured_virtual?" Expected for a virtual location; most sites see "+n.configured_country+".":""]})]}),i("div",{class:`fact ${a?.parity?"ok":a?.parity===!1?"err":"warn"}`,children:[i(p,{name:a?.parity?"ban":"triangle-alert"}),i("div",{children:[a==null?"Ad blocking: checking…":a.parity?`Ads blocked on the VPN too (${a.blocked_on_both} of ${a.tested} test domains)`:a.parity===!1?`Ad blocking differs: ${a.blocked_on_both} of ${a.tested} test domains blocked on the VPN`:"Ad blocking could not be checked",a?.gravity?.vpn!=null&&i("div",{class:"small muted",children:[Ei(a.gravity.vpn)," domains on the block list"]})]})]}),i("details",{class:"fact-details",children:[i("summary",{class:`fact ${d?"ok":"err"}`,children:[i(p,{name:d?"server":"octagon-alert"}),i("div",{children:o.length?`${s} of ${o.length} containers healthy`:"Containers: unknown"}),i("span",{class:"dots","aria-hidden":"true",children:o.map(([,v])=>i("span",{class:`dot${v.startsWith("running")&&!v.includes("unhealthy")?"":" bad"}`}))})]}),i("div",{class:"group container-list",children:o.map(([v,l])=>i("div",{class:"row",children:[i("div",{class:"row-main",children:i("div",{class:"row-title mono",children:v})}),i("div",{class:"row-end",children:l.replace(":"," · ")})]}))})]})]}),i("a",{class:`btn btn-primary btn-block hero-action${M.value?" disabled":""}`,href:M.value?"/switch":"/locations",children:[i(p,{name:M.value?"loader-circle":"globe",class:M.value?"spin":void 0}),M.value?"View progress":"Change location"]})]}),n?.recent?.length?i(N,{children:[i("h2",{class:"section-label",children:"Recent"}),i("div",{class:"group",children:n.recent.map(v=>{const l=v===n.configured_country;return i("button",{class:"row",disabled:l||M.value,"aria-disabled":l||M.value,onClick:()=>Q.value=v,children:[i(W,{code:r(v),size:"s"}),i("div",{class:"row-main",children:i("div",{class:"row-title",children:v})}),i("div",{class:"row-end",children:l?i(N,{children:[i(p,{name:"check"}),"Current"]}):i(p,{name:"chevron-right"})})]})})})]}):null]})}function Ge(e){return e.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()}function In({c:e,current:n,disabled:t}){const r=[e.virtual?"Virtual location":null,e.cities.length>1?`${e.cities.length} cities`:e.cities[0]&&e.cities[0]!==e.name?e.cities[0]:null].filter(Boolean).join(" · ");return i("button",{class:"row",disabled:n||t,"aria-disabled":n||t,onClick:()=>Q.value=e.name,children:[i(W,{code:e.code,size:"s"}),i("div",{class:"row-main",children:[i("div",{class:"row-title",children:e.name}),r&&i("div",{class:`row-sub${e.virtual?" virtual-line":""}`,children:r})]}),i("div",{class:"row-end",children:n?i(N,{children:[i(p,{name:"check"}),"Current"]}):i(p,{name:"chevron-right"})})]})}function Li(){const[e,n]=A(""),t=Y.value,r=T.value?.configured_country??null,o=T.value?.recent??[],s=M.value,c=K(()=>new Map((t?.countries??[]).map(h=>[h.name,h])),[t]),a=K(()=>{const h=t?.countries??[];if(!e.trim())return h;const v=Ge(e.trim());return h.filter(l=>Ge(l.name).includes(v)||l.cities.some(f=>Ge(f).includes(v)))},[t,e]),d=K(()=>{const h=new Map;for(const v of a){const l=v.name[0].toUpperCase();h.set(l,[...h.get(l)??[],v])}return[...h.entries()]},[a]),u=(h,v)=>{const l=v.map(f=>c.get(f)).filter(f=>!!f);return l.length?i(N,{children:[i("h2",{class:"section-label",children:h}),i("div",{class:"group",children:l.map(f=>i(In,{c:f,current:f.name===r,disabled:s}))})]}):null};return i("section",{class:"screen","aria-labelledby":"loc-title",children:[i("div",{class:"screen-head",children:i("h1",{class:"screen-title",id:"loc-title",children:"Locations"})}),i("div",{class:"search",role:"search",children:[i("label",{class:"visually-hidden",for:"country-search",children:"Search countries or cities"}),i("div",{class:"search-box",children:[i(p,{name:"search"}),i("input",{id:"country-search",class:"input",type:"search",placeholder:"Search countries or cities",autocomplete:"off",autocapitalize:"off",spellcheck:!1,enterkeyhint:"search",value:e,onInput:h=>n(h.target.value)})]})]}),s&&i("div",{class:"banner info",children:[i(p,{name:"loader-circle",class:"spin"}),i("div",{children:"A switch is running. You can pick a new location when it is done."})]}),ve.value&&i("div",{class:"banner err",role:"alert",children:[i(p,{name:"octagon-alert"}),i("div",{children:ve.value})]}),!t&&!ve.value&&i("p",{class:"muted",children:"Loading locations…"}),t&&!e.trim()&&u("Favourites",t.favourites),t&&!e.trim()&&u("Recent",o.filter(h=>!t.favourites.includes(h))),t&&i(N,{children:[i("h2",{class:"section-label",children:e.trim()?`${a.length} result${a.length===1?"":"s"}`:`All locations (${t.countries.length})`}),d.map(([h,v])=>i("div",{class:"group letter-group","aria-label":h,children:v.map(l=>i(In,{c:l,current:l.name===r,disabled:s}))})),!a.length&&i("p",{class:"muted",children:["No location matches “",e,"”."]}),i("p",{class:"small muted legal",children:[i(p,{name:"map-pin",class:"inline-icon"})," Virtual locations use a server in another country with an IP registered to the chosen one. Some sites may show the server's real country."]})]})]})}const Ln=["stopping","restarting","verifying","ready"];function Ai(e,n){for(let t=e.length-1;t>=0;t--)if(e[t].phase===n)return e[t].message}function Ri(e,n,t){const r=e.phase,o=r==="rolling_back"||r==="rolled_back"||r==="rollback_failed",s=o?2:r==="aborted"?Math.max(0,Ln.indexOf(n.at(-2)?.phase||"stopping")):Ln.indexOf(r),c=r==="preparing"?0:s,a=e.verify_deadline?Math.max(0,e.verify_deadline-t):null,d=[{key:"stopping",title:`Stopping ${e.from_country??"the VPN"}`,state:"pending",sub:r==="preparing"?"Checking and backing up the settings":"Coolify is stopping the VPN stack"},{key:"restarting",title:"Restarting VPN stack",state:"pending",sub:`Starting with ${e.to_country}`},{key:"verifying",title:"Checking everything",state:"pending",sub:r==="verifying"?`${Ai(n,"verifying")??"Running checks"}${a!=null?` · up to ${ft(a)} left`:""}`:"Tunnel, exit IP, DNS, ad blocking, containers"},{key:"ready",title:`Ready in ${e.to_country}`,state:"pending"}];return d.forEach((u,h)=>{r==="ready"||h<c?u.state="done":h===c&&(u.state=o||r==="aborted"?"failed":"active")}),r==="ready"&&e.warnings.length&&(d[3].state="warned"),(o||r==="aborted")&&(d[c].sub=e.reason??d[c].sub),r==="aborted"&&(d[c].title=c===0?"Stopped before any change":d[c].title),o&&(d.pop(),d.push({key:"rollback",title:r==="rollback_failed"?`Could not go back to ${e.from_country}`:`Back on ${e.from_country}`,sub:r==="rolling_back"?"Restoring the previous settings and restarting":r==="rolled_back"?"Previous settings restored and checked":"Action needed, see below",state:r==="rolling_back"?"active":r==="rolled_back"?"warned":"failed"})),d}const Ti={pending:"circle",active:"loader-circle",done:"check",failed:"x",warned:"triangle-alert"};function Bi({j:e}){const n=e.finished?e.finished-e.started:0;if(e.result==="success"){const t=e.warnings.length>0;return i("article",{class:"card result","aria-live":"polite",children:[i("div",{class:"result-head",children:[i("span",{class:`result-icon ${t?"warn":"ok"}`,children:i(p,{name:t?"map-pin":"circle-check"})}),i("div",{children:[i("h2",{class:"result-title",children:e.kind==="restore"?`Restored ${e.to_country}`:`Ready: ${e.to_country}`}),i("p",{class:"muted",children:["All checks passed in ",ft(n)]})]})]}),e.warnings.map(r=>i("p",{class:"banner warn mt-4",children:[i(p,{name:"triangle-alert"}),r]})),i("dl",{class:"kv",children:[i("dt",{children:"Exit IP"}),i("dd",{class:"mono",children:e.exit_ip??"unknown"}),i("dt",{children:"Located in"}),i("dd",{children:e.exit_country??"unknown"}),i("dt",{children:"Finished"}),i("dd",{children:e.finished?Oe(e.finished):"…"})]})]})}return e.result==="rolled_back"?i("article",{class:"card result",role:"alert",children:[i("div",{class:"result-head",children:[i("span",{class:"result-icon warn",children:i(p,{name:"undo-2"})}),i("div",{children:[i("h2",{class:"result-title",children:["Switch failed, back on ",e.from_country]}),i("p",{class:"muted",children:e.reason})]})]}),i("p",{class:"mt-4",children:["Nothing is broken: the VPN is running on ",e.from_country," again and was checked. You can try another location."]})]}):e.result==="rollback_failed"?i("article",{class:"card result",role:"alert",children:[i("div",{class:"result-head",children:[i("span",{class:"result-icon err",children:i(p,{name:"octagon-alert"})}),i("div",{children:[i("h2",{class:"result-title",children:"Rollback failed, action needed"}),i("p",{class:"muted",children:e.reason})]})]}),i("p",{class:"mt-4",children:"The VPN may be down. The previous settings were restored to the file, but the stack did not pass its checks. Open Coolify and check your VPN service, or follow “Manual recovery” in the README."}),e.backup&&i("p",{class:"small muted mt-2",children:["Backup: ",i("span",{class:"mono",children:e.backup})]})]}):i("article",{class:"card result",role:"alert",children:i("div",{class:"result-head",children:[i("span",{class:"result-icon warn",children:i(p,{name:"ban"})}),i("div",{children:[i("h2",{class:"result-title",children:"Nothing was changed"}),i("p",{class:"muted",children:e.reason})]})]})})}function Di(){const{query:e,route:n}=Ue(),[t,r]=A(Date.now()/1e3),o=e.id;F(()=>{o&&!ge.value.some(_=>_.id===o)&&Se()},[o]);const s=o?ge.value.find(_=>_.id===o)??null:null,c=b.value&&(!o||b.value.id===o)?b.value:null,a=c??s??T.value?.last??null,d=a?.result==="running";if(F(()=>{if(!d)return;const _=window.setInterval(()=>r(Date.now()/1e3),1e3);return()=>window.clearInterval(_)},[d]),!a)return i("section",{class:"screen",children:[i("div",{class:"screen-head",children:i("h1",{class:"screen-title",children:"Switch"})}),i("p",{class:"muted",children:"No switch yet."}),i("a",{class:"btn btn-primary mt-4",href:"/locations",children:"Choose a location"})]});const u=Y.value?.countries??[],h=_=>u.find(P=>P.name===_)?.code??null,v=c?j.value:[],l=Ri(a,v,t),f=(a.finished??t)-a.started;return i("section",{class:"screen","aria-labelledby":"prog-title",children:[i("div",{class:"progress-head",children:[i(W,{code:h(a.from_country),size:"m"}),i("span",{class:"trip-arrow",children:i(p,{name:"arrow-right"})}),i(W,{code:h(a.to_country),size:"m"}),i("div",{children:[i("h1",{class:"result-title",id:"prog-title",children:d?`Switching to ${a.to_country}`:`${a.from_country??"?"} to ${a.to_country}`}),i("p",{class:"timer",children:d?i(N,{children:["Elapsed ",i("span",{class:"mono",children:on(f)})]}):i(N,{children:[Oe(a.started)," · took ",i("span",{class:"mono",children:on(f)})]})})]})]}),i("ol",{class:"stages","aria-label":"Progress",children:l.map(_=>i("li",{class:`stage ${_.state}`,"aria-current":_.state==="active"?"step":void 0,children:[i("span",{class:"stage-icon",children:_.state!=="pending"&&i(p,{name:Ti[_.state],class:_.state==="active"?"spin":void 0})}),i("div",{children:[i("div",{class:"stage-title",children:[_.title,i("span",{class:"visually-hidden",children:[", ",_.state]})]}),_.sub&&_.state!=="pending"&&i("p",{class:"stage-sub",children:_.sub})]})]}))}),d&&i("p",{class:"banner info",children:[i(p,{name:"info"}),"You can leave this screen. If this device uses the exit node, it loses internet for a moment while the stack restarts."]}),!d&&i(Bi,{j:a}),v.length>0&&i("details",{class:"log",children:[i("summary",{children:[i(p,{name:"chevron-right"}),"Details (",v.length," steps)"]}),i("ol",{class:"log-lines",children:v.map(_=>i("li",{children:[i("span",{class:"t",children:Oe(_.ts)}),i("span",{class:`s-${_.status}`,children:_.status==="ok"?"OK":_.status==="fail"?"FAIL":_.status==="warn"?"WARN":"…"}),i("span",{children:_.message})]}))})]}),!d&&a.failures.length>0&&v.length===0&&i("details",{class:"log",children:[i("summary",{children:[i(p,{name:"chevron-right"}),"Technical details"]}),i("ol",{class:"log-lines",children:a.failures.map(_=>i("li",{children:[i("span",{class:"s-fail",children:"FAIL"}),i("span",{}),i("span",{children:_})]}))})]}),!d&&i("div",{class:"sheet-actions mt-5",children:[i("button",{class:"btn btn-secondary",onClick:()=>n("/activity"),children:"All activity"}),i("button",{class:"btn btn-primary",onClick:()=>n("/"),children:"Done"})]})]})}const An={success:{label:"Done",cls:"ok",icon:"circle-check"},rolled_back:{label:"Rolled back",cls:"warn",icon:"undo-2"},rollback_failed:{label:"Rollback failed",cls:"err",icon:"octagon-alert"},aborted:{label:"Not changed",cls:"warn",icon:"ban"},interrupted:{label:"Interrupted",cls:"err",icon:"triangle-alert"},running:{label:"Running",cls:"prog",icon:"loader-circle"}};function Hi(){F(()=>{Se()},[]);const e=Y.value?.countries??[],n=r=>e.find(o=>o.name===r)?.code??null,t=[];for(const r of ge.value){const o=Ni(r.started),s=t.at(-1);s&&s[0]===o?s[1].push(r):t.push([o,[r]])}return i("section",{class:"screen","aria-labelledby":"act-title",children:[i("div",{class:"screen-head",children:i("h1",{class:"screen-title",id:"act-title",children:"Activity"})}),!ge.value.length&&i("p",{class:"muted",children:"No switches yet."}),t.map(([r,o])=>i("div",{class:"day",children:[i("h2",{class:"section-label",children:r}),i("div",{class:"group",children:o.map(s=>{const c=An[s.result]??An.aborted,a=s.result==="success"?s.warnings.length?"Virtual location: some sites may see another country.":null:s.reason;return i("a",{class:"entry row",href:`/switch?id=${encodeURIComponent(s.id)}`,children:[i("div",{class:"entry-flags","aria-hidden":"true",children:[i(W,{code:n(s.from_country),size:"s"}),i(p,{name:"arrow-right"}),i(W,{code:n(s.to_country),size:"s"})]}),i("div",{class:"row-main",children:[i("div",{class:"entry-top",children:[i("span",{class:"entry-route",children:s.kind==="restore"?`Restore ${s.to_country}`:`${s.from_country??"?"} to ${s.to_country}`}),i("span",{class:`pill ${c.cls}`,children:[i(p,{name:c.icon}),c.label]})]}),i("div",{class:"entry-meta",children:[Oe(s.started),s.finished?` · took ${on(s.finished-s.started)}`:""]}),a&&i("div",{class:"entry-note",children:a})]})]})})})]}))]})}let vt=null;const _t=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1,Oi=()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===!0;function Ui(e){const n="=".repeat((4-e.length%4)%4),t=atob((e+n).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(t,r=>r.charCodeAt(0))}async function ze(){return(await navigator.serviceWorker.ready).pushManager.getSubscription()}async function Vi(){const e={stopping:!0,restarting:!0,ready:!0,failed:!0,rollback_failed:!0},n=await $("/api/push/config");if(!n.enabled)return{kind:"server-off",prefs:e};if(vt=n.public_key,!("serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window))return{kind:_t()&&!Oi()?"needs-install":"unsupported",prefs:e};if(Notification.permission==="denied")return{kind:"blocked",prefs:e};const r=await ze();if(!r)return{kind:"off",prefs:e};const o=await $("/api/push/status",{endpoint:r.endpoint});return o.subscribed?{kind:"on",prefs:o.prefs}:{kind:"on",prefs:(await $("/api/push/subscribe",{subscription:r.toJSON(),prefs:o.prefs})).prefs}}async function ji(){if(await Notification.requestPermission()!=="granted")throw new Error("Permission was not granted.");const t=await(await navigator.serviceWorker.ready).pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:Ui(vt)}),r={stopping:!0,restarting:!0,ready:!0,failed:!0,rollback_failed:!0};return(await $("/api/push/subscribe",{subscription:t.toJSON(),prefs:r})).prefs}async function Fi(e){const n=await ze();if(!n)throw new Error("This device is not subscribed.");return(await $("/api/push/prefs",{endpoint:n.endpoint,prefs:e})).prefs}async function Wi(){const e=await ze();if(!e)throw new Error("This device is not subscribed.");return await $("/api/push/test",{endpoint:e.endpoint}),"Test sent. It should arrive in a few seconds."}async function zi(){const e=await ze();e&&(await $("/api/push/unsubscribe",{endpoint:e.endpoint}).catch(()=>{}),await e.unsubscribe().catch(()=>{}))}const qi=[{key:"stopping",label:"Switch started",sub:"“Switching to Japan”"},{key:"restarting",label:"Restarting",sub:"“Restarting VPN stack”"},{key:"ready",label:"Ready",sub:"“Ready: Japan”, with the exit IP"},{key:"failed",label:"Switch failed",sub:"“Switch failed, rolled back to Singapore”"},{key:"rollback_failed",label:"Rollback failed",sub:"The VPN may be down. Keep this on."}];function Ji({checked:e,onChange:n,label:t}){return i("span",{class:"switch",children:[i("input",{type:"checkbox",role:"switch","aria-label":t,checked:e,onChange:r=>n(r.target.checked)}),i("span",{})]})}function Ki(){const[e,n]=A({kind:"loading",prefs:{}}),[t,r]=A(null),[o,s]=A(null),[c,a]=A(!1),d=()=>Vi().then(n).catch(v=>n({kind:"unsupported",prefs:{},error:v.message}));F(()=>{d()},[]);async function u(v){a(!0),s(null),r(null);try{await v()}catch(l){s(l instanceof Error?l.message:String(l))}a(!1)}const h={loading:"Checking…","server-off":"Notifications are turned off on the server (VAPID keys not set).","needs-install":"On iPhone, notifications only work from the Home Screen app.",unsupported:"This browser can't receive push notifications.",blocked:"Notifications are blocked for this app. Allow them in iOS Settings > Notifications > VPN Switcher, then come back.",off:"Off on this device.",on:"On for this device."};return i(N,{children:[i("h2",{class:"section-label",children:"Notifications"}),i("div",{class:"group",children:[i("div",{class:"row",children:[i(p,{name:e.kind==="on"?"bell":"bell-off"}),i("div",{class:"row-main",children:[i("div",{class:"row-title",children:"This device"}),i("div",{class:"row-sub",children:h[e.kind]})]}),e.kind==="on"&&i("span",{class:"pill ok",children:[i(p,{name:"check"}),"On"]})]}),e.kind==="on"&&qi.map(v=>i("label",{class:"row",children:[i("div",{class:"row-main",children:[i("div",{class:"row-title",children:v.label}),i("div",{class:"row-sub",children:v.sub})]}),i(Ji,{label:v.label,checked:e.prefs[v.key]!==!1,onChange:l=>u(async()=>{const f=await Fi({...e.prefs,[v.key]:l});n({...e,prefs:f})})})]}))]}),e.kind==="needs-install"&&i("ol",{class:"card install",children:[i("li",{children:["Tap the ",i("strong",{children:"Share"})," button in Safari."]}),i("li",{children:["Choose ",i("strong",{children:"Add to Home Screen"}),", then ",i("strong",{children:"Add"}),"."]}),i("li",{children:["Open ",i("strong",{children:"VPN Switcher"})," from the Home Screen and come back here."]})]}),i("div",{class:"button-row",children:[e.kind==="off"&&i("button",{class:"btn btn-primary",disabled:c,onClick:()=>u(async()=>{const v=await ji();n({kind:"on",prefs:v}),r("Notifications are on. Send a test to check.")}),children:[i(p,{name:"bell"}),"Turn on notifications"]}),e.kind==="on"&&i("button",{class:"btn btn-secondary",disabled:c,onClick:()=>u(async()=>r(await Wi())),children:"Send a test"}),e.kind==="on"&&i("button",{class:"btn btn-plain",disabled:c,onClick:()=>u(async()=>{await zi(),await d()}),children:"Turn off on this device"})]}),t&&i("p",{class:"banner info",role:"status",children:[i(p,{name:"info"}),t]}),o&&i("p",{class:"banner err",role:"alert",children:[i(p,{name:"octagon-alert"}),o]}),i("p",{class:"small muted",children:[_t()?"Needs iOS 16.4 or later. ":"","If this device uses the exit node, notifications sent while the stack restarts (mainly “Restarting”) can arrive late, because its internet goes through the VPN that is restarting. On iPhone each stage may show as its own notification."]})]})}function Yi(){const e=T.value,n=Y.value?.virtual_source;return i("section",{class:"screen","aria-labelledby":"set-title",children:[i("div",{class:"screen-head",children:i("h1",{class:"screen-title",id:"set-title",children:"Settings"})}),i(Ki,{}),i("h2",{class:"section-label",children:"About"}),i("div",{class:"group",children:[i("div",{class:"row",children:[i("div",{class:"row-main",children:i("div",{class:"row-title",children:"Version"})}),i("div",{class:"row-end mono",children:e?.version??"…"})]}),i("div",{class:"row",children:[i("div",{class:"row-main",children:[i("div",{class:"row-title",children:"Locations"}),i("div",{class:"row-sub",children:"Surfshark WireGuard servers"})]}),i("div",{class:"row-end",children:Y.value?.countries.length??"…"})]}),i("div",{class:"row",children:i("div",{class:"row-main",children:[i("div",{class:"row-title",children:"Virtual-location list"}),i("div",{class:"row-sub",children:n?`${n.source==="bundled"?"Built-in copy":"Updated from Surfshark"}${n.fetched?`, ${new Date(n.fetched).toLocaleDateString()}`:""}`:"…"})]})})]}),i("h2",{class:"section-label",children:"Account"}),i("div",{class:"group",children:i("button",{class:"row",onClick:()=>yi(),children:[i(p,{name:"log-out"}),i("div",{class:"row-main",children:i("div",{class:"row-title",children:"Sign out on this device"})})]})})]})}function Gi(){const[e,n]=A(""),[t,r]=A(null),[o,s]=A(!1);async function c(a){a.preventDefault(),s(!0),r(null);try{await mi(e)}catch(d){r(d instanceof Error?d.message:"Sign-in failed"),s(!1)}}return i("main",{class:"main login",children:[i("img",{src:et("icon-192.png"),alt:"",width:64,height:64}),i("h1",{class:"screen-title",children:"VPN Switcher"}),i("p",{class:"muted",children:"Change where your VPN exits."}),i("form",{onSubmit:c,children:[i("div",{class:"field",children:[i("label",{for:"password",children:"Password"}),i("input",{id:"password",class:"input no-icon",type:"password",autocomplete:"current-password",value:e,onInput:a=>n(a.target.value),required:!0})]}),i("button",{class:"btn btn-primary btn-block",type:"submit",disabled:o||!e,children:[o&&i(p,{name:"loader-circle",class:"spin"}),"Sign in"]}),i("p",{class:"error-text",role:"alert",children:t})]})]})}function Qi(){return F(()=>{wi()},[]),F(()=>{O.value&&(ee(),bi(),Se())},[O.value]),O.value===null?null:O.value?i(be,{children:[i(Ci,{children:i(Zn,{children:[i(ie,{path:"/",component:En}),i(ie,{path:"/locations",component:Li}),i(ie,{path:"/switch",component:Di}),i(ie,{path:"/activity",component:Hi}),i(ie,{path:"/settings",component:Yi}),i(ie,{default:!0,component:En})]})}),i($i,{}),i(Mi,{})]}):i(Gi,{})}kt(i(Qi,{}),document.getElementById("app"));"serviceWorker"in navigator&&navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(()=>{});
