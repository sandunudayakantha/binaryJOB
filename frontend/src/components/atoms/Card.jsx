import { cn } from '../../utils/cn.js';
export function Card({ className, children, ...props }) {
  return <div className={cn('card', className)} {...props}>{children}</div>;
}
