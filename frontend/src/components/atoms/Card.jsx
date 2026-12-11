import { cn } from '../../utils/cn.js';
export function Card({ className, children }) {
  return <div className={cn('card', className)}>{children}</div>;
}
