# 古書閣 — DESIGN BIBLE (압도적 리빌드)

> 이 문서는 모든 팬아웃 에이전트의 **필독 헌법**이다. 무드·팔레트·재질·조명·모션·금지사항이 여기서 결정된다.
> 견본 코드(`lib/textures.ts`, `lib/materials.ts`, `components/three/env/Lighting.tsx`,
> `components/three/arch/RoomShell.tsx`, `components/three/arch/Vitrine.tsx`,
> `components/three/books/SeonjangBook.tsx`, `components/three/books/ArtifactPedestal.tsx`)와
> 함께 읽어라. **견본과 동급의 완성도**가 통과 기준이다.

---

## 0. 무드 (확정)
- **전통 한옥 보고(寶庫)** + **시네마틱 박물관 조명**. 따뜻하고 고풍스럽고 경건하다.
- 중앙은 **웅장한 돔 로툰다**(천창 oculus 빛기둥), 사방에 4개 테마 전시실.
- 키워드: 먹·원목·단청·한지·황동·황금·주칠. 빛은 따뜻하고 그림자는 부드럽고 깊다.
- 레퍼런스 정서: 국립중앙박물관 "사유의 방" × 전통 한옥 대청 × 보물 전시관.

## 1. 팔레트 (lib/constants.ts `PALETTE` 단일 출처 — 하드코딩 금지, 반드시 import)
| 토큰 | hex | 용도 |
|---|---|---|
| ink | #15100b | 가장 어두운 먹, 배경/그림자 |
| woodDark | #2e2016 | 원목 짙은 부분, 기둥/보 |
| woodMid | #5a3f28 | 원목 기본, 마루/벽판 |
| woodLight | #7d5a38 | 원목 하이라이트 |
| brass | #c9a96e | 황동/금 기본(기존 gold 유지) |
| brassBright | #e8c878 | 금 하이라이트/엠블럼 |
| brassDeep | #9a7c44 | 금 음영 |
| hanji | #efe4cf | 한지 따뜻한 백색(빛·종이) |
| hanjiDim | #d9cba8 | 한지 음영 |
| lacquer | #8c2f23 | 주칠(붉은 옻) 액센트 |
| 단청: red #b23a2e · 청록 #2e7d6b · 황 #d9a441 · 군청 #2d4a7a · 백록 #8fae8f | | 단청·천 표지 |
| lightWarm | #ffe6c0 | 따뜻한 키라이트 |
| lightLantern | #ffcf8a | 한지 등롱 빛 |

- **금지**: 보라색 그라데이션, 순백(#fff) 평면, 형광색, Inter/Roboto/Arial 폰트, 회색 콘크리트(이번 무드 아님).
- 모든 발광(emissive)은 **절제**. 황동·금만 미세하게(≤0.12). 책/벽은 발광 0.

## 2. 재질 규칙 (lib/materials.ts 프리셋 + lib/textures.ts 텍스처 — 직접 meshStandardMaterial 난사 금지)
- **PBR 필수**: 큰 표면(바닥/벽/마루/기둥/석재/종이/천)은 반드시 `lib/textures.ts`의 절차적 텍스처(map+normalMap+roughnessMap, 필요시 aoMap) 사용. 단색 평면 금지.
- 금속(황동/금)은 `metalness≥0.85, roughness 0.2~0.35`, envMap 반사로 표현(텍스처 불필요).
- 유리는 `Vitrine`의 공용 글래스만 사용(직접 투명 평면 금지).
- 텍스처는 `repeat`로 타일링하되 표면 스케일에 맞춰 0.5~4 사이. `colorSpace`=SRGB(map), normal/rough=Linear.
- 텍스처 함수는 **캐시 키**로 1회 생성·공유(과생성 금지).

## 3. 조명 (env/Lighting.tsx가 전역 — 방은 액센트만)
- IBL: drei `<Environment>` + `<Lightformer>` 따뜻한 스튜디오 리그(키 위·필 옆·림 뒤). `background={false}`.
- 키: directional 1개 + `<SoftShadows>`(PCSS). 그림자 카메라는 씬 전체 커버.
- hemisphere(따뜻한 하늘/어두운 바닥) 약하게.
- 방/복도 액센트는 저비용 pointLight 소수 + 한지 등롱. **그림자 던지는 라이트는 전역 키 1개로 제한**(성능).
- 천창 oculus·창문에서 **빛기둥(god ray)**: 가짜 볼류메트릭(가산 원뿔 메시 + Sparkles 먼지).

## 4. 후처리 (env/PostFX.tsx)
- 순서: N8AO(은은한 코너 AO) → Bloom(intensity 0.25~0.4, threshold 0.75) → ToneMapping(ACES/AgX) → Vignette(0.3) → SMAA.
- 과하지 않게. 톤매핑 exposure ~1.1~1.3. 필름 그레인(Noise) 아주 약하게 선택적.

## 5. 에셋 사실감 (books/ — 핵심 중의 핵심)
유물 형태는 데이터 `form` 필드로 분기: `book`(선장본) · `scroll`(두루마리) · `stele`(석각) · `set`(다권 책갑).
- **선장본(SeonjangBook, 견본)**: 박스 금지. ① 한지 페이지 블록(3면에 page-edge 텍스처: 미세 가로결·불규칙·아이보리) ② 천/한지 표지(보)가 위·아래·책등 감싸며 약간 오버행 + fabric weave normal ③ 책등 **오침안정법** 5침 실 스티치(가는 선+매듭) ④ **제첨**(표지 좌상단 크림색 제목 쪽지 — 실제 제목을 세로쓰기 캘리그래피 canvas 텍스처로) ⑤ 귀중본은 귀싸개(금속 모서리). 노화: 미세 폭싱·가장자리 마모.
- **두루마리(Scroll)**: 말린 한지 원통 + 양끝 목재/옥 축(軸). 일부 펼쳐진 자락에 텍스트/그림 텍스처. (무구정광대다라니경)
- **석각(StoneStele)**: 화강암/대리석 슬랩 + 음각. 천상열차분야지도는 별자리 음각 텍스처 + 탁본 느낌.
- **다권 책갑(VolumeSet)**: 여러 권을 묶은 책갑(상자) 또는 첩첩 쌓인 권질. (실록 1893권·승정원일기)
- 각 유물은 **개별 받침대(ArtifactPedestal)** 위 유리 진열장(Vitrine) 안. 받침대엔 **명패**(제목+국보번호 음각 canvas 텍스처).

## 6. 인터랙션 (인터랙티브)
- hover: 유리 하이라이트 + 스포트라이트 강화 + 명패 발광 + 커서 pointer.
- click: **시네마틱 인스펙트** — 카메라가 유물 앞으로 부드럽게 비행, 유물이 진열장에서 살짝 떠올라 천천히 회전, 유리 페이드, 상세 패널 슬라이드인. ESC/바깥클릭으로 복귀.
- 이동: WASD + 드래그 시점(데스크톱), 가상 조이스틱(모바일). 부드러운 가감속. (PlayerController 계승·개선)
- 추가: 미니맵(새 레이아웃), 나침반/방 라벨 HUD, 입찰 시 금가루 파티클.

## 7. 성능 가드 (무회귀 최우선)
- `next build` 그린 + 클라이언트 렌더 무크래시가 절대 성공조건.
- transmission/reflector는 비싸다 → 로비 바닥 reflector 1곳, 진열장 글래스는 공용 저비용 글래스 기본.
- 인스턴싱/머지로 드로우콜 억제. 파티클 수 절제(≤1500). 그림자맵 1024 이하.
- SSR 안전: 텍스처·canvas 생성은 클라이언트에서만(`typeof document` 가드). Canvas는 `ssr:false`.
- 좌표/충돌은 `lib/navmesh.ts` 단일 출처를 PlayerController·Minimap이 공유(레이아웃 변경 무회귀).

## 8. 격리 규약 (팬아웃)
- 한 에이전트 = 한 파일만 수정/생성. 다른 파일 건드리지 마라.
- 공용 토대(constants/textures/materials/data/navmesh/Lighting/RoomShell/Vitrine/SeonjangBook/ArtifactPedestal)는 **읽기만**, 수정 금지(이미 본체가 확정).
- 빌드는 돌리지 마라(통합 단계에서 본체가). 자기 단위만 견본 수준으로 완성.
