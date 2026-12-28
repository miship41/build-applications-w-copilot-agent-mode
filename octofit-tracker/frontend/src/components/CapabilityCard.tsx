import { useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/client.js';

type CapabilityCardProps<T> = {
  title: string;
  description: string;
  path: string;
  dataKey: string;
  emptyText: string;
  renderItem: (item: T, index: number) => ReactNode;
};

type LoadState<T> =
  | { status: 'loading'; items: T[] }
  | { status: 'success'; items: T[] }
  | { status: 'error'; items: T[] };

export function CapabilityCard<T>({
  title,
  description,
  path,
  dataKey,
  emptyText,
  renderItem,
}: CapabilityCardProps<T>) {
  const [state, setState] = useState<LoadState<T>>({
    status: 'loading',
    items: [],
  });

  useEffect(() => {
    let active = true;

    setState({ status: 'loading', items: [] });

    getJson<Record<string, T[]>>(path)
      .then((payload) => {
        if (!active) return;

        const items = Array.isArray(payload[dataKey]) ? payload[dataKey] : [];
        setState({ status: 'success', items });
      })
      .catch((error: unknown) => {
        if (!active) return;

        console.error(error);
        setState({ status: 'error', items: [] });
      });

    return () => {
      active = false;
    };
  }, [path, dataKey]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>

        {state.status === 'loading' && (
          <p role="status" className="mb-0">
            Loading {title.toLowerCase()}...
          </p>
        )}

        {state.status === 'error' && (
          <p role="alert" className="text-danger mb-0">
            Unable to load {title.toLowerCase()}. Please try again.
          </p>
        )}

        {state.status === 'success' && state.items.length === 0 && (
          <p className="mb-0">{emptyText}</p>
        )}

        {state.status === 'success' && state.items.length > 0 && (
          <ul className="list-group">
            {state.items.map((item, index) => (
              <li className="list-group-item" key={index}>
                {renderItem(item, index)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}