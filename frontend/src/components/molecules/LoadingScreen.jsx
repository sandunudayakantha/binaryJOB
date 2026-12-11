import { Spinner } from '../atoms/Spinner.jsx';
export function LoadingScreen() {
  return (
    <div className="flex min-h-[300px] items-center justify-center">
      <Spinner className="h-8 w-8" />
    </div>
  );
}
