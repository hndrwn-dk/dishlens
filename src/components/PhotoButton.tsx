import { ReactNode } from 'react';

interface PhotoButtonProps {
  label: string;
  icon: ReactNode;
  camera?: boolean; // open the camera straight away
  disabled: boolean;
  onPick: (photo: File) => void;
  className: string;
}

export default function PhotoButton({ label, icon, camera, disabled, onPick, className }: PhotoButtonProps) {
  return (
    <label
      className={`btn relative w-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-tomato ${className}`}
    >
      {icon}
      {label}
      <input
        type="file"
        className="sr-only"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        onChange={(event) => {
          const photo = event.target.files?.[0];
          event.target.value = '';
          if (photo) onPick(photo);
        }}
        disabled={disabled}
      />
    </label>
  );
}
