export abstract class BaseValueObject<TProps extends object> {
  public readonly props: Readonly<TProps>;

  constructor(props: TProps) {
    this.props = Object.freeze({ ...props });
  }

  public equals(other?: BaseValueObject<TProps>): boolean {
    if (!other) {
      return false;
    }
    return JSON.stringify(this.props) === JSON.stringify(other.props);
  }
}
