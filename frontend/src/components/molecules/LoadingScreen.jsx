import { Spinner } from '../atoms/Spinner.jsx';

export function LoadingScreen({ compact = false, className = '' }) {
  return (
    <div className={`flex items-center justify-center ${compact ? 'min-h-[120px]' : 'min-h-[300px]'} ${className}`}>
      <Spinner className="h-8 w-8" />
    </div>
  );
}
