export class EventSerializer {
  static serialize(event: unknown): Record<string, unknown> {
    return JSON.parse(
      JSON.stringify(event, (_, value) =>
        typeof value === "bigint" ? value.toString() : value,
      ),
    );
  }
}
