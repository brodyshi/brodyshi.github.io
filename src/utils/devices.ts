import { z } from 'astro/zod';

import { config } from '../config.ts';
import data from '../data/devices.json' with { type: 'json' };

const transaction = z.strictObject({
  date: z.iso.date().describe('Date in YYYY-MM-DD format.'),
  price: z
    .number()
    .nonnegative()
    .multipleOf(0.01)
    .describe(`Amount in ${config.currency}.`)
    .optional(),
});

export const usageStatus = ['active', 'standby', 'idle'] as const;
export type UsageStatus = (typeof usageStatus)[number];

const change = z.strictObject({
  date: z.iso.date(),
  status: z.enum(usageStatus),
});

const deviceSchema = z
  .strictObject({
    category: z
      .string()
      .trim()
      .min(1)
      .describe(
        'Devices in the same category appear together on the timeline.',
      ),
    title: z.string().trim().min(1).describe('Device name.'),
    purchase: transaction,
    history: z
      .array(change)
      .describe(
        'Devices start in use on the purchase date. List status changes in chronological order.',
      )
      .optional(),
    sale: transaction.optional(),
    note: z.string().trim().min(1).optional(),
  })
  .superRefine((device, ctx) => {
    let previous = device.purchase.date;
    device.history?.forEach(({ date }, index) => {
      if (date < previous) {
        ctx.addIssue({
          code: 'custom',
          path: ['history', index, 'date'],
          message:
            'A status change cannot precede the purchase or the previous status change.',
        });
      } else {
        previous = date;
      }
    });
    if (device.sale && device.sale.date < previous) {
      ctx.addIssue({
        code: 'custom',
        path: ['sale', 'date'],
        message:
          'The sale date cannot precede the purchase or the last status change.',
      });
    }
  })
  .transform((device) => ({
    ...device,
    purchase: { ...device.purchase, price: device.purchase.price ?? null },
    sale: device.sale && { ...device.sale, price: device.sale.price ?? null },
    history: device.history ?? [],
    note: device.note ?? null,
  }));

export type Device = z.infer<typeof deviceSchema>;
export const devicesSchema = z.strictObject({
  $schema: z.literal('./devices.schema.json'),
  devices: z.array(deviceSchema),
});

export function getDevices() {
  return devicesSchema.parse(data).devices;
}
