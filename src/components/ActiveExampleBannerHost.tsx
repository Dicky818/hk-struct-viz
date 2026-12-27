import { ActiveExampleBanner } from './ActiveExampleBanner';
import { useBeamStore } from '../store/useBeamStore';
import { useColumnStore } from '../store/useColumnStore';
import { useSlabStore } from '../store/useSlabStore';
import { useWallStore } from '../store/useWallStore';
import { useStairStore } from '../store/useStairStore';
import { usePadFootingStore } from '../store/usePadFootingStore';
import { usePileCapStore } from '../store/usePileCapStore';
import type { ActiveElement } from '../types/structural';

interface ActiveExampleBannerHostProps {
  activeElement: ActiveElement;
  appVersion: string;
  gitSha: string;
  onOpenLibrary: () => void;
}

export function ActiveExampleBannerHost({
  activeElement,
  appVersion,
  gitSha,
  onOpenLibrary,
}: ActiveExampleBannerHostProps) {
  const beamInputs = useBeamStore((s) => s.inputs);
  const beamHover = useBeamStore((s) => s.hoverX);
  const colInputs = useColumnStore((s) => s.inputs);
  const slabInputs = useSlabStore((s) => s.inputs);
  const wallInputs = useWallStore((s) => s.inputs);
  const wallBars = useWallStore((s) => s.bars);
  const wallStationM = useWallStore((s) => s.stationM);
  const stairInputs = useStairStore((s) => s.inputs);
  const stairRatio = useStairStore((s) => s.stationRatio);
  const padInputs = usePadFootingStore((s) => s.inputs);
  const pileCapInputs = usePileCapStore((s) => s.inputs);

  const stateFingerprint = JSON.stringify(
    activeElement === 'beam'
      ? [beamInputs, beamHover]
      : activeElement === 'column'
      ? colInputs
      : activeElement === 'slab'
      ? slabInputs
      : activeElement === 'wall'
      ? [wallInputs, wallBars, wallStationM]
      : activeElement === 'pad-footing'
      ? padInputs
      : activeElement === 'pile-cap'
      ? pileCapInputs
      : [stairInputs, stairRatio]
  );

  return (
    <ActiveExampleBanner
      activeElement={activeElement}
      appVersion={appVersion}
      gitSha={gitSha}
      stateFingerprint={stateFingerprint}
      onOpenLibrary={onOpenLibrary}
    />
  );
}
