// Ajax client for the Songo server API
const API = {
  
  async request(path, method = 'GET', data = null) {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (data && method !== 'GET') {
      options.body = JSON.stringify(data);
    }
    
    try {
      const response = await fetch(path, options);
      const json = await response.json();
      
      if (!response.ok) {
        throw new Error(json.error || "Une erreur réseau est survenue.");
      }
      
      return json;
    } catch (e) {
      console.error(`API Error on ${path}:`, e);
      throw e;
    }
  },

  async createLobby() {
    return this.request('/api/create', 'POST');
  },

  async joinLobby(code) {
    return this.request('/api/join', 'POST', { code });
  },

  async getState(code, token) {
    return this.request(`/api/state?code=${code}&token=${token}`, 'GET');
  },

  async submitMove(code, token, pitIndex) {
    return this.request('/api/move', 'POST', { code, token, pitIndex });
  },

  async resetGame(code, token) {
    return this.request('/api/reset', 'POST', { code, token });
  }
};
