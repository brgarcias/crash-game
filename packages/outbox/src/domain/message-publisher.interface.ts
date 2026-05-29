export interface IMessagePublisher {
  publish(eventName: string, payload: unknown): Promise<void>;
}

export const MESSAGE_PUBLISHER = Symbol("MESSAGE_PUBLISHER");
