export const NOTIFICATION_PORT = Symbol('NOTIFICATION_PORT');

export interface NotificationPort {

  sendToToken(token: string, title: string, body: string): Promise<boolean>;
}
