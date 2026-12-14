import { Icon } from './Icon';

interface QuantityStepperProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  isDisabled?: boolean;
  onChange: (value: number) => void;
}

export const QuantityStepper = (props: QuantityStepperProps) => {
  const { label, value, min = 1, max, isDisabled = false, onChange } = props;
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        aria-label="One less"
        disabled={isDisabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Icon name="minus" size={18} />
      </button>
      <output>{value}</output>
      <button
        type="button"
        aria-label="One more"
        disabled={isDisabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
};
