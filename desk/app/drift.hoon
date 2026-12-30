::  drift: screensavers. serves the page at /apps/drift and keeps one small
::  json blob of settings (scene order, timing, toggles) for the owner.
::
::    GET  /apps/drift/api/settings   -> the saved json, or null
::    POST /apps/drift/api/settings   <- any json up to 4 kB
::
/+  default-agent, dbug, server, fresh
|%
+$  versioned-state  $%(state-0)
+$  state-0  [%0 settings=(unit @t)]
+$  card  card:agent:gall
--
%-  agent:dbug
=|  state-0
=*  state  -
^-  agent:gall
|_  =bowl:gall
+*  this  .
    def   ~(. (default-agent this %|) bowl)
++  on-init
  ^-  (quip card _this)
  :_  this
  [%pass /eyre/connect %arvo %e %connect [~ /apps/drift] dap.bowl]~
++  on-save  !>(state)
++  on-load  |=(old=vase `this(state !<(versioned-state old)))
++  on-poke
  |=  [=mark =vase]
  ^-  (quip card _this)
  ?.  ?=(%handle-http-request mark)  (on-poke:def mark vase)
  =+  !<([eyre-id=@ta req=inbound-request:eyre] vase)
  =/  give
    |=  p=simple-payload:http
    (give-simple-payload:app:server eyre-id (~(send fresh bowl req) p))
  ?.  authenticated.req
    [(give (login-redirect:gen:server request.req)) this]
  =/  site=(list @t)
    =/  s  site:(parse-request-line:server url.request.req)
    ?.(?=([%apps %drift *] s) ~ t.t.s)
  =?  site  ?=([%$ ~] site)  ~  ::  /apps/drift/ is the front page too (Glurff asks for it)
  =/  file
    |=  =path
    ^-  octs
    %-  as-octs:mimes:html
    .^(@t %cx (weld /(scot %p our.bowl)/[q.byk.bowl]/(scot %da now.bowl) path))
  =/  ok  |=([type=@t =octs] `simple-payload:http`[[200 ['content-type' type]~] `octs])
  ?+    site  [(give not-found:gen:server) this]
      ~           [(give (ok 'text/html' (file /web/index/html))) this]
      [%app ~]    [(give (ok 'text/javascript' (file /web/app/js))) this]
      [%style ~]  [(give (ok 'text/css' (file /web/style/css))) this]
      [%sigil ~]  [(give (ok 'text/javascript' (file /web/sigil/js))) this]
      [%icon ~]   [(give (ok 'image/png' (file /web/icon/png))) this]
  ::
      [%api %settings ~]
    ?:  ?=(%'POST' method.request.req)
      =/  body  body.request.req
      ?~  body  [(give [[400 ~] ~]) this]
      ?.  &((lte p.u.body 4.096) ?=(^ (de:json:html q.u.body)))  [(give [[400 ~] ~]) this]
      [(give [[204 ~] ~]) this(settings `q.u.body)]
    =/  out=@t  ?~(settings 'null' u.settings)
    [(give (ok 'application/json' (as-octs:mimes:html out))) this]
  ==
++  on-watch
  |=  =path
  ?:  ?=([%http-response @ ~] path)  `this
  (on-watch:def path)
++  on-arvo
  |=  [=wire =sign-arvo]
  ?.  ?=([%eyre %connect ~] wire)  (on-arvo:def wire sign-arvo)
  `this
++  on-peek   on-peek:def
++  on-agent  on-agent:def
++  on-leave  on-leave:def
++  on-fail   on-fail:def
--
