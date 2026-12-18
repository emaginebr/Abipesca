import type { ReactNode } from 'react';
import { asset } from '../utils/assets';

interface StateMessageProps {
  title: string;
  body?: string;
  /** Decorative illustration (path under app/public) */
  illustration?: string;
  action?: ReactNode;
  /** `alert` for errors, `status` for empty states */
  role?: 'status' | 'alert';
}

/** Empty / error state with an illustration of the prototype */
export const StateMessage = ({
  title,
  body,
  illustration = 'illustrations/illust-net.webp',
  action,
  role = 'status',
}: StateMessageProps) => (
  <div role={role} className="mx-[18px] flex flex-col items-center rounded-conecta-lg bg-white px-6 py-8 text-center shadow-conecta-1">
    <img src={asset(illustration)} alt="" aria-hidden="true" className="mb-4 h-28 w-auto object-contain opacity-90" />
    <h2 className="m-0 text-[17px] font-bold tracking-conecta-title text-conecta-marinho">{title}</h2>
    {body ? <p className="mb-0 mt-1.5 max-w-[30ch] text-[14px] leading-relaxed text-conecta-cinza-texto">{body}</p> : null}
    {action ? <div className="mt-5">{action}</div> : null}
  </div>
);

export default StateMessage;
