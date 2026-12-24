import { expect, test } from '@playwright/test';
import { executeGraphQL } from '../../src/api/graphql-client';

interface CheckoutSetupData {
  product: {
    variants: Array<{ id: string; name: string }>;
  } | null;
  checkoutCreate: {
    checkout: {
      id: string;
      token: string;
      email: string;
      lines: { length: number };
    } | null;
    errors: Array<{ field: string | null; message: string }>;
  };
  checkoutShippingAddressUpdate: {
    checkout: { id: string } | null;
    errors: Array<{ field: string | null; message: string }>;
  };
}

test('API-042 - creates a guest checkout with shipping details', async ({
  request,
}) => {
  const productResult = await executeGraphQL<{
    product: {
      variants: Array<{ id: string; name: string }>;
    } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );

  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const checkoutResult = await executeGraphQL<{
    checkoutCreate: CheckoutSetupData['checkoutCreate'];
  }>(request, {
    query: `
      mutation CreateGuestCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id token email lines { id } }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.checkout@example.com',
        lines: [{ quantity: 1, variantId: variant.id }],
      },
    },
  });

  expect(checkoutResult.httpResponse.status()).toBe(200);
  expect(checkoutResult.body.errors ?? []).toHaveLength(0);

  const createdCheckout = checkoutResult.body.data?.checkoutCreate;
  expect(createdCheckout?.errors).toEqual([]);
  expect(createdCheckout?.checkout).not.toBeNull();

  const checkoutId = createdCheckout?.checkout?.id;
  expect(checkoutId).toBeTruthy();

  if (!checkoutId) throw new Error('Checkout creation returned no ID.');

  const address = {
    firstName: 'QA',
    lastName: 'Automation',
    streetAddress1: '123 Test Street',
    city: 'Iloilo City',
    postalCode: '5000',
    country: 'PH',
    phone: '+639171234567',
  };

  const shippingResult = await executeGraphQL<{
    checkoutShippingAddressUpdate: CheckoutSetupData['checkoutShippingAddressUpdate'];
  }>(request, {
    query: `
      mutation SetCheckoutShipping(
        $checkoutId: ID!
        $shippingAddress: AddressInput!
      ) {
        checkoutShippingAddressUpdate(
          id: $checkoutId
          shippingAddress: $shippingAddress
        ) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: {
      checkoutId,
      shippingAddress: address,
    },
  });

  expect(shippingResult.httpResponse.status()).toBe(200);
  expect(shippingResult.body.errors ?? []).toHaveLength(0);

  const shipping = shippingResult.body.data?.checkoutShippingAddressUpdate;
  expect(shipping?.errors).toEqual([]);
  expect(shipping?.checkout?.id).toBe(checkoutId);
  const deliveryResult = await executeGraphQL<{
    checkout: {
      id: string;
      shippingMethods: Array<{ id: string; name: string }>;
    } | null;
  }>(request, {
    query: `
      query CheckoutShippingMethods($checkoutId: ID!) {
        checkout(id: $checkoutId) {
          id
          shippingMethods {
            id
            name
          }
        }
      }
    `,
    variables: { checkoutId },
  });

  expect(deliveryResult.httpResponse.status()).toBe(200);
  expect(deliveryResult.body.errors ?? []).toHaveLength(0);

  const methods = deliveryResult.body.data?.checkout?.shippingMethods ?? [];
  expect(methods.length).toBeGreaterThan(0);
  const selectedMethod = methods[0];

  const selectionResult = await executeGraphQL<{
    checkoutDeliveryMethodUpdate: {
      checkout: { id: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation SelectCheckoutDelivery(
        $checkoutId: ID!
        $deliveryMethodId: ID!
      ) {
        checkoutDeliveryMethodUpdate(
          id: $checkoutId
          deliveryMethodId: $deliveryMethodId
        ) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: {
      checkoutId,
      deliveryMethodId: selectedMethod.id,
    },
  });

  expect(selectionResult.httpResponse.status()).toBe(200);
  expect(selectionResult.body.errors ?? []).toHaveLength(0);

  const selection = selectionResult.body.data?.checkoutDeliveryMethodUpdate;
  expect(selection?.errors).toEqual([]);
  expect(selection?.checkout?.id).toBe(checkoutId);
  const gatewayResult = await executeGraphQL<{
    shop: {
      availablePaymentGateways: Array<{ id: string; name: string }>;
    };
  }>(request, {
    query: `
      query AvailableCheckoutGateways {
        shop {
          availablePaymentGateways(channel: "default-channel") {
            id
            name
          }
        }
      }
    `,
  });

  expect(gatewayResult.httpResponse.status()).toBe(200);
  expect(gatewayResult.body.errors ?? []).toHaveLength(0);

  const gateway = gatewayResult.body.data?.shop.availablePaymentGateways.find(
    ({ id }) => id === 'mirumee.payments.dummy',
  );

  expect(gateway).toBeDefined();
  if (!gateway) throw new Error('Saleor Dummy payment gateway is unavailable.');

  const paymentResult = await executeGraphQL<{
    paymentGatewayInitialize: {
      gatewayConfigs: Array<{ id: string; data: unknown; errors: Array<{ field: string | null; message: string }> }>;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation InitializeCheckoutPayment(
        $checkoutId: ID!
        $gateways: [PaymentGatewayToInitialize!]!
      ) {
        paymentGatewayInitialize(
          id: $checkoutId
          paymentGateways: $gateways
        ) {
          gatewayConfigs { id }
          errors { field message }
        }
      }
    `,
    variables: {
      checkoutId,
      gateways: [{ id: gateway.id }],
    },
  });

  expect(paymentResult.httpResponse.status()).toBe(200);
  expect(paymentResult.body.errors ?? []).toHaveLength(0);

  const initialized = paymentResult.body.data?.paymentGatewayInitialize;
  expect(initialized?.errors).toEqual([]);
  expect(initialized?.gatewayConfigs).toBeDefined();
  expect(initialized?.gatewayConfigs.length).toBeGreaterThan(0);
  expect(initialized?.gatewayConfigs[0].id).toBe(gateway.id);

  console.log('Payment gateway configuration returned:', initialized?.gatewayConfigs.length);
});
test('API-043 - creates a checkout with multiple product units', async ({
  request,
}) => {
  const productResult = await executeGraphQL<{
    product: {
      variants: Array<{ id: string; name: string }>;
    } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );

  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const result = await executeGraphQL<{
    checkoutCreate: {
      checkout: {
        id: string;
        lines: Array<{
          quantity: number;
          variant: { id: string };
        }>;
      } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateMultiUnitCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout {
            id
            lines {
              quantity
              variant { id }
            }
          }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.multiple.units@example.com',
        lines: [{ quantity: 2, variantId: variant.id }],
      },
    },
  });

  expect(result.httpResponse.status()).toBe(200);
  expect(result.body.errors ?? []).toHaveLength(0);

  const checkout = result.body.data?.checkoutCreate;

  expect(checkout?.errors).toEqual([]);
  expect(checkout?.checkout).not.toBeNull();

  const lines = checkout?.checkout?.lines ?? [];

  expect(lines).toHaveLength(1);
  expect(lines[0].quantity).toBe(2);
  expect(lines[0].variant.id).toBe(variant.id);
  expect(checkout?.checkout?.id).toBeTruthy();
});
test('API-044 - creates a checkout with multiple product variants', async ({
  request,
}) => {
  const productResult = await executeGraphQL<{
    product: {
      variants: Array<{ id: string; name: string }>;
    } | null;
  }>(request, {
    query: `
      query CheckoutProductVariants {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variants = productResult.body.data?.product?.variants ?? [];
  const medium = variants.find(({ name }) => name === 'M');
  const large = variants.find(({ name }) => name === 'L');

  expect(medium).toBeDefined();
  expect(large).toBeDefined();

  if (!medium || !large) {
    throw new Error('Required M and L variants were not found.');
  }

  const result = await executeGraphQL<{
    checkoutCreate: {
      checkout: {
        id: string;
        lines: Array<{
          quantity: number;
          variant: { id: string };
        }>;
      } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateMultiVariantCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout {
            id
            lines {
              quantity
              variant { id }
            }
          }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.multivariant@example.com',
        lines: [
          { quantity: 1, variantId: medium.id },
          { quantity: 2, variantId: large.id },
        ],
      },
    },
  });

  expect(result.httpResponse.status()).toBe(200);
  expect(result.body.errors ?? []).toHaveLength(0);

  const checkout = result.body.data?.checkoutCreate;
  expect(checkout?.errors).toEqual([]);
  expect(checkout?.checkout).not.toBeNull();

  const lines = checkout?.checkout?.lines ?? [];

  expect(lines).toHaveLength(2);
  expect(lines.map(({ variant }) => variant.id).sort()).toEqual(
    [medium.id, large.id].sort(),
  );
  expect(lines.reduce((total, line) => total + line.quantity, 0)).toBe(3);
  expect(checkout?.checkout?.id).toBeTruthy();
});
test('API-045 - retrieves checkout details and verifies cart contents', async ({
  request,
}) => {
  const productResult = await executeGraphQL<{
    product: {
      variants: Array<{ id: string; name: string }>;
    } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );

  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const email = 'qa.readback@example.com';

  const creation = await executeGraphQL<{
    checkoutCreate: {
      checkout: { id: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateCheckoutForReadback($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email,
        lines: [{ quantity: 2, variantId: variant.id }],
      },
    },
  });

  expect(creation.httpResponse.status()).toBe(200);
  expect(creation.body.errors ?? []).toHaveLength(0);

  const checkoutId = creation.body.data?.checkoutCreate.checkout?.id;
  expect(creation.body.data?.checkoutCreate.errors).toEqual([]);
  expect(checkoutId).toBeTruthy();

  if (!checkoutId) throw new Error('Checkout creation returned no ID.');

  const retrieval = await executeGraphQL<{
    checkout: {
      id: string;
      email: string;
      lines: Array<{
        quantity: number;
        variant: { id: string };
      }>;
    } | null;
  }>(request, {
    query: `
      query RetrieveCheckout($checkoutId: ID!) {
        checkout(id: $checkoutId) {
          id
          email
          lines {
            quantity
            variant { id }
          }
        }
      }
    `,
    variables: { checkoutId },
  });

  expect(retrieval.httpResponse.status()).toBe(200);
  expect(retrieval.body.errors ?? []).toHaveLength(0);

  const checkout = retrieval.body.data?.checkout;

  expect(checkout).not.toBeNull();
  expect(checkout?.id).toBe(checkoutId);
  expect(checkout?.email).toBe(email);
  expect(checkout?.lines).toHaveLength(1);
  expect(checkout?.lines[0].quantity).toBe(2);
  expect(checkout?.lines[0].variant.id).toBe(variant.id);
});
test('API-046 - updates checkout line quantity', async ({ request }) => {
  const productResult = await executeGraphQL<{
    product: { variants: Array<{ id: string; name: string }> } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );

  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const creation = await executeGraphQL<{
    checkoutCreate: {
      checkout: { id: string; lines: Array<{ id: string }> } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id lines { id } }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.quantity.update@example.com',
        lines: [{ quantity: 1, variantId: variant.id }],
      },
    },
  });

  expect(creation.httpResponse.status()).toBe(200);
  expect(creation.body.errors ?? []).toHaveLength(0);

  const created = creation.body.data?.checkoutCreate;
  expect(created?.errors).toEqual([]);

  const checkoutId = created?.checkout?.id;
  const lineId = created?.checkout?.lines[0]?.id;

  expect(checkoutId).toBeTruthy();
  expect(lineId).toBeTruthy();

  if (!checkoutId || !lineId) {
    throw new Error('Checkout or checkout line was not created.');
  }

  const update = await executeGraphQL<{
    checkoutLinesUpdate: {
      checkout: { id: string; lines: Array<{ id: string; quantity: number }> } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation UpdateCheckoutLine($checkoutId: ID!, $lines: [CheckoutLineUpdateInput!]!) {
        checkoutLinesUpdate(id: $checkoutId, lines: $lines) {
          checkout { id lines { id quantity } }
          errors { field message }
        }
      }
    `,
    variables: {
      checkoutId,
      lines: [{ lineId, quantity: 3 }],
    },
  });

  expect(update.httpResponse.status()).toBe(200);
  expect(update.body.errors ?? []).toHaveLength(0);

  const updated = update.body.data?.checkoutLinesUpdate;
  expect(updated?.errors).toEqual([]);
  expect(updated?.checkout?.id).toBe(checkoutId);
  expect(updated?.checkout?.lines).toHaveLength(1);
  expect(updated?.checkout?.lines[0].id).toBe(lineId);
  expect(updated?.checkout?.lines[0].quantity).toBe(3);
});
test('API-047 - removes a checkout line', async ({ request }) => {
  const productResult = await executeGraphQL<{
    product: { variants: Array<{ id: string; name: string }> } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );

  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const creation = await executeGraphQL<{
    checkoutCreate: {
      checkout: { id: string; lines: Array<{ id: string }> } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id lines { id } }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.line.remove@example.com',
        lines: [{ quantity: 1, variantId: variant.id }],
      },
    },
  });

  expect(creation.httpResponse.status()).toBe(200);
  expect(creation.body.errors ?? []).toHaveLength(0);

  const created = creation.body.data?.checkoutCreate;
  expect(created?.errors).toEqual([]);

  const checkoutId = created?.checkout?.id;
  const lineId = created?.checkout?.lines[0]?.id;

  expect(checkoutId).toBeTruthy();
  expect(lineId).toBeTruthy();

  if (!checkoutId || !lineId) {
    throw new Error('Checkout or checkout line was not created.');
  }

  const removal = await executeGraphQL<{
    checkoutLinesDelete: {
      checkout: { id: string; lines: Array<{ id: string }> } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation RemoveCheckoutLine($checkoutId: ID!, $lineId: ID!) {
        checkoutLinesDelete(id: $checkoutId, linesIds: [$lineId]) {
          checkout { id lines { id } }
          errors { field message }
        }
      }
    `,
    variables: { checkoutId, lineId },
  });

  expect(removal.httpResponse.status()).toBe(200);
  expect(removal.body.errors ?? []).toHaveLength(0);

  const removed = removal.body.data?.checkoutLinesDelete;
  expect(removed?.errors).toEqual([]);
  expect(removed?.checkout?.id).toBe(checkoutId);
  expect(removed?.checkout?.lines).toHaveLength(0);
});
test('API-048 - updates checkout email address', async ({ request }) => {
  const productResult = await executeGraphQL<{
    product: { variants: Array<{ id: string; name: string }> } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );
  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const creation = await executeGraphQL<{
    checkoutCreate: {
      checkout: { id: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.email.original@example.com',
        lines: [{ quantity: 1, variantId: variant.id }],
      },
    },
  });

  expect(creation.httpResponse.status()).toBe(200);
  expect(creation.body.errors ?? []).toHaveLength(0);

  const created = creation.body.data?.checkoutCreate;
  expect(created?.errors).toEqual([]);

  const checkoutId = created?.checkout?.id;
  expect(checkoutId).toBeTruthy();
  if (!checkoutId) throw new Error('Checkout creation returned no ID.');

  const newEmail = 'qa.email.updated@example.com';

  const update = await executeGraphQL<{
    checkoutEmailUpdate: {
      checkout: { id: string; email: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation UpdateCheckoutEmail($checkoutId: ID!, $email: String!) {
        checkoutEmailUpdate(id: $checkoutId, email: $email) {
          checkout { id email }
          errors { field message }
        }
      }
    `,
    variables: { checkoutId, email: newEmail },
  });

  expect(update.httpResponse.status()).toBe(200);
  expect(update.body.errors ?? []).toHaveLength(0);

  const updated = update.body.data?.checkoutEmailUpdate;
  expect(updated?.errors).toEqual([]);
  expect(updated?.checkout?.id).toBe(checkoutId);
  expect(updated?.checkout?.email).toBe(newEmail);
});
test('API-049 - updates and persists checkout shipping address', async ({
  request,
}) => {
  const productResult = await executeGraphQL<{
    product: { variants: Array<{ id: string; name: string }> } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );
  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const creation = await executeGraphQL<{
    checkoutCreate: {
      checkout: { id: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'qa.shipping.update@example.com',
        lines: [{ quantity: 1, variantId: variant.id }],
      },
    },
  });

  expect(creation.httpResponse.status()).toBe(200);
  expect(creation.body.errors ?? []).toHaveLength(0);

  const checkoutId = creation.body.data?.checkoutCreate.checkout?.id;
  expect(creation.body.data?.checkoutCreate.errors).toEqual([]);
  expect(checkoutId).toBeTruthy();
  if (!checkoutId) throw new Error('Checkout creation returned no ID.');

  const address = {
    firstName: 'Updated',
    lastName: 'Customer',
    streetAddress1: '456 Automation Avenue',
    city: 'Iloilo City',
    postalCode: '5000',
    country: 'PH',
    phone: '+639171234567',
  };

  const update = await executeGraphQL<{
    checkoutShippingAddressUpdate: {
      checkout: { id: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation UpdateCheckoutShipping(
        $checkoutId: ID!
        $shippingAddress: AddressInput!
      ) {
        checkoutShippingAddressUpdate(
          id: $checkoutId
          shippingAddress: $shippingAddress
        ) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: { checkoutId, shippingAddress: address },
  });

  expect(update.httpResponse.status()).toBe(200);
  expect(update.body.errors ?? []).toHaveLength(0);
  expect(update.body.data?.checkoutShippingAddressUpdate.errors).toEqual([]);
  expect(
    update.body.data?.checkoutShippingAddressUpdate.checkout?.id,
  ).toBe(checkoutId);

  const retrieval = await executeGraphQL<{
    checkout: {
      id: string;
      shippingAddress: {
        firstName: string;
        lastName: string;
        streetAddress1: string;
        city: string;
        postalCode: string;
        country: { code: string };
        phone: string;
      } | null;
    } | null;
  }>(request, {
    query: `
      query RetrieveCheckoutShipping($checkoutId: ID!) {
        checkout(id: $checkoutId) {
          id
          shippingAddress {
            firstName
            lastName
            streetAddress1
            city
            postalCode
            country { code }
            phone
          }
        }
      }
    `,
    variables: { checkoutId },
  });

  expect(retrieval.httpResponse.status()).toBe(200);
  expect(retrieval.body.errors ?? []).toHaveLength(0);

  const savedAddress = retrieval.body.data?.checkout?.shippingAddress;
  expect(retrieval.body.data?.checkout?.id).toBe(checkoutId);
  expect(savedAddress).toMatchObject({
    firstName: address.firstName,
    lastName: address.lastName,
    streetAddress1: address.streetAddress1,
    city: address.city.toUpperCase(),
    postalCode: address.postalCode,
    country: { code: address.country },
    phone: address.phone,
  });
});

test('API-051 - rejects checkout creation with an invalid email', async ({
  request,
}) => {
  const productResult = await executeGraphQL<{
    product: { variants: Array<{ id: string; name: string }> } | null;
  }>(request, {
    query: `
      query CheckoutProduct {
        product(slug: "ascii-tee", channel: "default-channel") {
          variants { id name }
        }
      }
    `,
  });

  expect(productResult.httpResponse.status()).toBe(200);
  expect(productResult.body.errors ?? []).toHaveLength(0);

  const variant = productResult.body.data?.product?.variants.find(
    ({ name }) => name === 'M',
  );
  expect(variant).toBeDefined();
  if (!variant) throw new Error('Size M variant was not found.');

  const result = await executeGraphQL<{
    checkoutCreate: {
      checkout: { id: string } | null;
      errors: Array<{ field: string | null; message: string }>;
    };
  }>(request, {
    query: `
      mutation CreateCheckout($input: CheckoutCreateInput!) {
        checkoutCreate(input: $input) {
          checkout { id }
          errors { field message }
        }
      }
    `,
    variables: {
      input: {
        channel: 'default-channel',
        email: 'not-an-email',
        lines: [{ quantity: 1, variantId: variant.id }],
      },
    },
  });

  expect(result.httpResponse.status()).toBe(200);
  expect(result.body.errors ?? []).toHaveLength(0);

  const payload = result.body.data?.checkoutCreate;
  expect(payload).toBeDefined();
  expect(payload?.checkout).toBeNull();
  expect(payload?.errors.length).toBeGreaterThan(0);
  expect(
    payload?.errors.some(
      ({ field, message }) =>
        field?.toLowerCase() === 'email' || /email/i.test(message),
    ),
  ).toBe(true);
});
