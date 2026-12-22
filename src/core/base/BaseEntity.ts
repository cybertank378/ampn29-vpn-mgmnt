export abstract class BaseEntity<TProps extends object, TId = string | number> {
  public readonly id: TId;
  protected readonly props: TProps;

  constructor(id: TId, props: TProps) {
    this.id = id;
    this.props = props;
  }

  public equals(other?: BaseEntity<TProps, TId>): boolean {
    if (!other) {
      return false;
    }
    return this.id === other.id;
  }

  public toProps(): TProps {
    return { ...this.props };
  }
}
