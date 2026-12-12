const subscribers = new Map();

exports.subscribe = (userId, response) => {
  const key = String(userId);
  const connections = subscribers.get(key) || new Set();
  connections.add(response);
  subscribers.set(key, connections);
  return () => {
    connections.delete(response);
    if (connections.size === 0) subscribers.delete(key);
  };
};

exports.publish = (userId, notification) => {
  const connections = subscribers.get(String(userId));
  if (!connections?.size) return;
  const payload = `event: notification\ndata: ${JSON.stringify(notification)}\n\n`;
  for (const response of connections) {
    try {
      response.write(payload);
    } catch {
      connections.delete(response);
    }
  }
};
