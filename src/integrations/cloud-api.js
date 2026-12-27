/** Scaffold Meta WhatsApp Cloud API. Exige app Meta, número empresarial e webhook HTTPS. */
export function createCloudApiAdapter({ accessToken = '', phoneNumberId = '', graphVersion = 'v21.0' } = {}) {
  return {
    configured: Boolean(accessToken && phoneNumberId),
    async sendText(_to, _text) {
      throw new Error('Cloud API scaffold apenas. Implemente webhook e envio Graph API ' + graphVersion + ' antes de ativar.');
    }
  };
}
