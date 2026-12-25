import { ReactNode } from 'react';

interface PhotoButtonProps {
  label: string;
  icon: ReactNode;
  camera?: boolean; // open the camera straight away
  disabled: boolean;
  onPick: (photo: File) => void;
  className?: string;
}

export default function PhotoButton({ label, icon, camera, disabled, onPick, className = '' }: PhotoButtonProps) {
  return (
    <label
      className={`flex-1 flex-col items-center justify-center h-32 px-2 text-center border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 has-disabled:opacity-50 has-disabled:cursor-not-allowed has-focus-visible:outline-2 has-focus-visible:outline-green-700 ${className || 'flex'}`}
    >
      {icon}
      <span className="font-medium text-gray-800">{label}</span>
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
