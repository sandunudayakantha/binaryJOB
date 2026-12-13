import { cn } from '../../utils/cn.js';

export function Skeleton({ className, ...props }) {
  return <div aria-hidden="true" className={cn('skeleton', className)} {...props} />;
}
