import { VueWrapper } from '@vue/test-utils';
import {
  BlockType,
  DisplayTempUnit,
  ResetData,
  ResetReason,
  SparkPlatform,
  SparkStatusDescription,
  SysInfoBlock,
} from 'brewblox-proto/ts';
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { useSparkStore } from '@/plugins/spark/store';
import { bloxQty } from '@/utils/quantity';
import { mountBlockWidget } from '../../../../../../test/block-widget';
import SysInfoWidget from '../SysInfoWidget.vue';

const sysInfo = (
  resetReason: ResetReason,
  resetData: number,
): SysInfoBlock => ({
  id: 'SystemInfo',
  serviceId: 'sparkey',
  type: BlockType.SysInfo,
  data: {
    deviceId: '',
    platform: SparkPlatform.PLATFORM_ESP,
    version: '',
    releaseDate: '',
    protocolVersion: '',
    protocolDate: '',
    ip: '0.0.0.0',
    uptime: bloxQty('0s'),
    updatesPerSecond: 0,
    systemTime: '',
    timeZone: 'etc/UTC',
    tempUnit: DisplayTempUnit.TEMP_CELSIUS,
    displayBrightness: 255,
    voltage5: 5,
    voltageExternal: 12,
    memoryFree: 0,
    memoryFreeContiguous: 0,
    memoryFreeLowest: 0,
    resetReason,
    resetData,
  },
});

async function mountSysInfo(
  resetReason: ResetReason,
  resetData: number,
): Promise<VueWrapper> {
  const wrapper = mountBlockWidget(
    SysInfoWidget,
    sysInfo(resetReason, resetData),
    {
      stubs: {
        BlockWidgetToolbar: true,
        Card: true,
        LabeledField: true,
      },
    },
  );
  // The widget renders only once its service has a status, which mountBlockWidget leaves unset
  useSparkStore().$patch((state) => {
    state.statuses = { sparkey: {} as SparkStatusDescription };
  });
  await nextTick();
  return wrapper;
}

async function resetDetail(
  resetReason: ResetReason,
  resetData: number,
): Promise<string> {
  const wrapper = await mountSysInfo(resetReason, resetData);
  return wrapper.find('[label="Reset detail"]').text();
}

describe('SysInfoWidget', () => {
  it('names the panic code after a panic', async () => {
    expect(await resetDetail(ResetReason.RESET_REASON_PANIC, 13)).toBe(
      'Stack overflow',
    );
  });

  it('gives the number of a panic code it does not know', async () => {
    expect(await resetDetail(ResetReason.RESET_REASON_PANIC, 15)).toBe(
      'Panic code 15',
    );
  });

  it('names the reset data after any other reason', async () => {
    expect(
      await resetDetail(
        ResetReason.RESET_REASON_SOFTWARE,
        ResetData.CBOX_FACTORY_RESET,
      ),
    ).toBe('Factory reset command');
  });

  it("gives an application's code in hex", async () => {
    expect(await resetDetail(ResetReason.RESET_REASON_SOFTWARE, 0xab)).toBe(
      'Application code 0xAB',
    );
  });

  it('gives the number of reset data below 0x80 that it does not know', async () => {
    expect(await resetDetail(ResetReason.RESET_REASON_SOFTWARE, 42)).toBe(
      'Code 42',
    );
  });

  it('shows no detail when the reset data is zero', async () => {
    const wrapper = await mountSysInfo(ResetReason.RESET_REASON_PANIC, 0);

    expect(wrapper.find('[label="Last reset reason"]').exists()).toBe(true);
    expect(wrapper.find('[label="Reset detail"]').exists()).toBe(false);
  });
});
