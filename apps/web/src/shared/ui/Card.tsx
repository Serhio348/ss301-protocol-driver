import "./Card.css";
import type { PropsWithChildren, ReactNode } from "react";

type CardProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  className?: string;
}>;

export function Card({ title, subtitle, rightSlot, className, children }: CardProps) {
  return (
    <section className={`ui-card${className ? ` ${className}` : ""}`}>
      <header className="ui-card__header">
        <div>
          <h3 className="ui-card__title">{title}</h3>
          {subtitle ? <p className="ui-card__subtitle">{subtitle}</p> : null}
        </div>
        {rightSlot ? <div>{rightSlot}</div> : null}
      </header>
      <div className="ui-card__body">{children}</div>
    </section>
  );
}
