/* Campaign rooms use the same transports as arcade, with their own presence format. */
const PCStoryRoom = (room, role, code) => {
  const id = Math.random().toString(36).slice(2);
  let partner = null;
  let received = -Infinity, creatorSkin = '';
  let lastSerial = -1;
  let serial = 0;
  let sent = -Infinity, nextSend = null;
  let lastPayload = '';

  function receive(now) {
    for (const peer of room.peers()) {
      if (peer.sameTab || peer.kind !== 'viewer') continue;
      const p = peer.presence?.story;
      if (!p || p.role !== (role === 'h' ? 'g' : 'h')) continue;
      if (typeof p.id !== 'string' || !/^[a-z0-9]{1,20}$/.test(p.id)) continue;
      if (partner && p.id !== partner) continue;
      if (p.to && p.to !== id) continue;
      if (!Number.isSafeInteger(p.serial) || p.serial <= lastSerial) continue;
      partner = p.id;
      lastSerial = p.serial;
      if (p.to !== id) return null;
      creatorSkin = room.official ? readCreatorSkin(peer.presence) : '';
      received = now;
      return p.data;
    }
    return null;
  }

  function send(now, snapshot) {
    // Sample guest controls at up to 60 Hz. Unchanged controls still use the
    // heartbeat below. Keep the much larger host snapshot at 30 Hz.
    const interval = role === 'g' ? 1 / 60 : 1 / 30;
    if (!room.connected() || (nextSend !== null && now < nextSend - .001)) return;
    const data = typeof snapshot === 'function' ? snapshot() : snapshot;
    const payload = JSON.stringify([partner, data]);
    if (payload === lastPayload && now - sent < .5) return;
    lastPayload = payload;
    // Preserve fractional time across host frames on high-refresh screens.
    nextSend = (role === 'h' ? Math.max(now - interval / 2, nextSend ?? now) : now) + interval;
    sent = now;
    room.presence({ story: { role, id, to: partner, serial: ++serial, data } }).catch(() => {});
  }

  return {
    role, code, receive, send,
    get creatorSkin() { return creatorSkin; },
    ready: now => room.connected() && now - received < 1.8,
    leave: () => room.leave().catch(() => {})
  };
};
