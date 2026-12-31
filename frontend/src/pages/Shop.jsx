import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Info } from 'lucide-react';
import LocationPicker from '../components/LocationPicker';
import ShopStatus from '../components/ShopStatus';
import { Button, Card, ErrorState, FormError, LoadingState, PageHeader, TextField, focusFirstError } from '../components/ui';
import { apiErrorMessage } from '../lib/api';
import { getMyShop, registerShop } from '../lib/endpoints';
import { formatDate } from '../lib/format';
import { hasCoordinates } from '../lib/geo';
import {
  EMPTY_SHOP,
  INDIAN_STATES,
  SHOP_LIMITS,
  fieldErrorsFromResponse,
  toShopPayload,
  validateShop,
} from '../lib/shop';

/**
 * /shop: the registration form when the user has no shop yet (GET /recyclers/my-shop
 * answers 404), otherwise the shop's details and verification status.
 */
export default function Shop() {
  const [state, setState] = useState({ status: 'loading' });
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const shop = await getMyShop();
      setState(shop ? { status: 'ready', shop } : { status: 'none' });
    } catch (error) {
      setState({ status: 'error', error: apiErrorMessage(error, 'Could not load your shop.') });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (state.status === 'loading') {
    return (
      <>
        <PageHeader title="Your shop" />
        <LoadingState label="Checking for your shop" />
      </>
    );
  }

  if (state.status === 'error') {
    return (
      <>
        <PageHeader title="Your shop" />
        <div className="mt-10">
          <ErrorState title="Couldn’t load your shop" message={state.error} onRetry={load} />
        </div>
      </>
    );
  }

  if (state.status === 'none') {
    return (
      <>
        <PageHeader
          title="Register your shop"
          description="Add a shop that collects, repairs or recycles electronics. An administrator checks every shop before it appears in the recycler list."
        />
        <ShopForm
          onRegistered={(shop) => {
            setNotice('Your shop was registered. It will show as Pending Approval until an administrator verifies it.');
            setState({ status: 'ready', shop });
            window.scrollTo(0, 0);
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="My shop" description="Your registered shop and its verification status." />
      <p aria-live="polite" className="sr-only">
        {notice}
      </p>
      {notice && (
        <p className="mt-6 rounded-2xl bg-sage px-4 py-3 text-forest" aria-hidden="true">
          {notice}
        </p>
      )}
      <ShopDetails shop={state.shop} />
    </>
  );
}

function ShopDetails({ shop }) {
  const rows = [
    ['Address', shop.address],
    ['City', shop.city],
    ['State', shop.state],
    ['Pincode', shop.pincode],
    ['Contact number', shop.contact_number],
    ['Email', shop.email],
    ['Registered', formatDate(shop.created_at, { long: true })],
  ];
  const mapped = hasCoordinates(shop);

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <Card as="article" className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-2xl">{shop.name}</h2>
          <ShopStatus verified={shop.is_verified} />
        </div>

        <dl className="mt-6 divide-y divide-ink/10 border-t border-ink/10">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-muted">{label}</dt>
              <dd className={`break-words ${value ? '' : 'text-muted'}`}>{value || 'Not given'}</dd>
            </div>
          ))}
          <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">Location</dt>
            <dd>
              {mapped ? (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${shop.latitude}&mlon=${shop.longitude}#map=17/${shop.latitude}/${shop.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="num inline-flex min-h-11 items-center gap-1.5 text-forest underline underline-offset-4"
                >
                  {shop.latitude.toFixed(5)}, {shop.longitude.toFixed(5)}
                  <ExternalLink size={14} aria-hidden="true" />
                  <span className="sr-only"> (opens OpenStreetMap in a new tab)</span>
                </a>
              ) : (
                <span className="text-muted">Not on the map</span>
              )}
            </dd>
          </div>
        </dl>
        <p className="mt-6 text-sm text-muted">Changing your shop details isn’t available yet.</p>
      </Card>

      <Card className="min-w-0 self-start">
        <div className="flex items-start gap-3">
          <Info size={20} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-xl font-medium">{shop.is_verified ? 'Verified' : 'Pending Approval'}</h2>
            {shop.is_verified ? (
              <p className="mt-2 text-muted">
                An administrator has verified your shop. It now appears in{' '}
                <Link to="/recyclers" className="text-forest underline underline-offset-4">
                  Find a recycler
                </Link>
                .
              </p>
            ) : (
              <p className="mt-2 text-muted">
                An administrator will check your shop details. Until then your shop won’t appear in the recycler list.
                Only an administrator can change this status.
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

function ShopForm({ onRegistered }) {
  const [values, setValues] = useState(EMPTY_SHOP);
  const [location, setLocation] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const field = (name) => ({
    id: `shop-${name}`,
    value: values[name],
    error: errors[name],
    disabled: submitting,
    onChange: (event) => {
      const { value } = event.target;
      setValues((v) => ({ ...v, [name]: value }));
      setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setFormError('');
    const nextErrors = validateShop(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setFormError('Please fix the highlighted fields.');
      focusFirstError(form);
      return;
    }

    setSubmitting(true);
    try {
      const shop = await registerShop(toShopPayload(values, location));
      onRegistered(shop);
    } catch (error) {
      // Typed values stay in the form so nothing has to be re-entered.
      const serverErrors = fieldErrorsFromResponse(error);
      setErrors(serverErrors);
      setFormError(
        error.response?.status === 403
          ? 'Your account isn’t active, so a shop can’t be registered. Please contact the PunarMulya team.'
          : apiErrorMessage(error, 'Could not register your shop.'),
      );
      setSubmitting(false);
      if (Object.keys(serverErrors).length) focusFirstError(form);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-10 grid gap-8 lg:grid-cols-2">
      <Card as="fieldset" disabled={submitting} className="min-w-0">
        <legend className="sr-only">Shop details</legend>
        <h2 className="text-2xl">Shop details</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <TextField
            {...field('name')}
            label="Shop name"
            autoComplete="organization"
            maxLength={SHOP_LIMITS.name}
            className="sm:col-span-2"
            required
          />
          <TextField
            {...field('address')}
            label="Address"
            hint="Shop number, building and street."
            autoComplete="street-address"
            maxLength={SHOP_LIMITS.address}
            className="sm:col-span-2"
            required
          />
          <TextField
            {...field('city')}
            label="City"
            autoComplete="address-level2"
            maxLength={SHOP_LIMITS.city}
            required
          />
          <TextField
            {...field('state')}
            label="State"
            list="shop-state-options"
            autoComplete="address-level1"
            maxLength={SHOP_LIMITS.state}
            required
          />
          <datalist id="shop-state-options">
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <TextField
            {...field('pincode')}
            label="Pincode (optional)"
            hint="6 digits."
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={7}
          />
          <TextField
            {...field('contact_number')}
            label="Mobile number (optional)"
            hint="10 digits. +91 is fine."
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={16}
          />
          <TextField
            {...field('email')}
            label="Email (optional)"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={SHOP_LIMITS.email}
            className="sm:col-span-2"
          />
        </div>
      </Card>

      <Card className="min-w-0">
        <LocationPicker
          value={location}
          onChange={(next) => {
            setLocation(next);
            setErrors((e) => ({ ...e, location: undefined }));
          }}
          error={errors.location}
          disabled={submitting}
        />
      </Card>

      <div className="lg:col-span-2">
        <FormError>{formError}</FormError>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button type="submit" className="px-6 py-3 text-lg" disabled={submitting}>
            {submitting ? 'Registering…' : 'Register shop'}
          </Button>
          <p className="text-sm text-ink/80">New shops show as Pending Approval until an administrator verifies them.</p>
        </div>
      </div>
    </form>
  );
}
