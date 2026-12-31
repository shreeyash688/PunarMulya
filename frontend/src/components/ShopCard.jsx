import { useCallback, useEffect, useRef, useState } from 'react';
import { useSpotlight } from '../lib/motion';
import { ChevronRight, Store } from 'lucide-react';
import ShopStatus from './ShopStatus';
import { Button, ButtonLink, Card, LinkCard } from './ui';
import { getMyShop } from '../lib/endpoints';

/**
 * Dashboard card. No shop yet is a normal state ("Register your shop");
 * an existing shop links to My Shop with its verification status.
 */
export default function ShopCard() {
  const [state, setState] = useState({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const shop = await getMyShop();
      setState({ status: 'ready', shop });
    } catch {
      setState({ status: 'error' });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === 'loading') {
    return (
      <Card padding="p-6" aria-busy="true">
        <p className="text-muted">Checking for your shop…</p>
      </Card>
    );
  }

  if (state.status === 'error') {
    return (
      <Card padding="p-6">
        <p>Your shop details couldn’t be loaded.</p>
        <Button variant="secondary" className="mt-4" onClick={load}>
          Try again
        </Button>
      </Card>
    );
  }

  if (state.shop) {
    const { shop } = state;
    return (
      <LinkCard to="/shop" padding="p-6" aria-label={`My shop: ${shop.name}, ${shop.is_verified ? 'Verified' : 'Pending Approval'}`}>
        <p className="flex items-center gap-2 text-sm text-muted">
          <Store size={16} aria-hidden="true" /> My shop
        </p>
        <div className="mt-2 flex items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-xl font-medium">{shop.name}</h2>
          <ChevronRight size={18} className="mt-1.5 shrink-0 text-muted" aria-hidden="true" />
        </div>
        <p className="mt-1 text-sm text-muted">{shop.city}</p>
        <div className="mt-4">
          <ShopStatus verified={shop.is_verified} />
        </div>
      </LinkCard>
    );
  }

  return <RegisterShopCard />;
}

/** Invitation to register a shop. On laptops a soft light follows the cursor across it. */
function RegisterShopCard() {
  const ref = useRef(null);
  useSpotlight(ref);
  return (
    <Card ref={ref} padding="p-6" className="fx-spotlight">
      <Store size={22} className="text-forest" aria-hidden="true" />
      <h2 className="mt-3 text-xl font-medium">Do you run an e-waste shop?</h2>
      <p className="mt-2 text-muted">
        Register it so people can find it in the recycler list once an administrator verifies it.
      </p>
      <ButtonLink to="/shop" variant="secondary" className="mt-5">
        Register your shop
      </ButtonLink>
    </Card>
  );
}
