// Standalone Google Apps Script, V8. No spreadsheet or user data required.
function doPost(e) {
  const reply = data => ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)
  const lock = LockService.getScriptLock()
  try {
    if (!e.postData || e.postData.contents.length > 1024) return reply({error:'invalid'})
    const req = JSON.parse(e.postData.contents)
    if (!lock.tryLock(3000)) return reply({error:'busy'})
    const cache = CacheService.getScriptCache()
    const key = 'frost-v6'
    const rooms = JSON.parse(cache.get(key) || '[]')
    const result = matchRoom(rooms, req, Date.now())
    if (!result.error) cache.put(key, JSON.stringify(rooms), 90)
    return reply(result)
  } catch (_) {
    return reply({error:'unavailable'})
  } finally {
    if (lock.hasLock()) lock.releaseLock()
  }
}

function matchRoom(rooms, req, now) {
  const invalid = {error:'invalid'}
  if (!req || req.v !== 6) return invalid
  for (let i=rooms.length-1;i>=0;i--) if (rooms[i].expires <= now) rooms.splice(i,1)
  const {op, id, owner, mode, level, filter} = req
  const token = x => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x)
  const known = rooms.find(r => r.id === id)
  if (op !== 'find') {
    if (!token(id) || !token(owner) || (known && known.owner !== owner)) return invalid
    if (op === 'close') {
      if (known) rooms.splice(rooms.indexOf(known),1)
      return {ok:true}
    }
    if (op !== 'host' || !['classic','first','night','partners'].includes(mode) ||
        !Number.isInteger(level) || level < 0 || level > 4) return invalid
    if (known) {
      known.expires = now+30000
      return {ok:true}
    }
  } else if (!['any','duel','coop'].includes(filter)) return invalid

  // Two players accepting the fallback simultaneously share one matching lobby.
  if (op === 'find' || req.merge === true) {
    const eligible = rooms.filter(r => r.held <= now && (op === 'find'
      ? filter === 'any' || (filter === 'coop') === (r.mode === 'partners')
      : r.mode === mode && r.level === level && r.merge))
    if (eligible.length) {
      const picked = eligible[Math.floor(Math.random()*eligible.length)]
      picked.held = now+25000
      return {ok:true,room:{id:picked.id,mode:picked.mode,level:picked.level}}
    }
  }
  if (op === 'host') {
    if (rooms.length >= 300) return {error:'busy'}
    rooms.push({id,owner,mode,level,merge:req.merge===true,held:0,expires:now+30000})
  }
  return {ok:true}
}
