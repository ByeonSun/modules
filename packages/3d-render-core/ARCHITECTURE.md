# 코어 수정 지도
|파일|책임과 진입점|
|---|---|
|src/core.js|mount가 캔버스, WebGL 컨텍스트, 입력, 관찰자, 프레임 예약을 소유한다. configure와 update가 상태 변경을 검증한다.|
|src/batch.js|buildBatch가 GLSL 컴파일·링크, 정점과 인스턴스 버퍼 업로드, VAO 설정을 수행하고 draw와 dispose를 반환한다.|
|demo/demo.js|ring으로 테스트 데이터를 생성하고 DOM 버튼을 공개 API에 연결한다.|
|demo/index.html|크기가 정해진 호스트와 데모 전용 스타일을 제공한다.|

## 한 프레임의 경로
1. mount → update → buildBatch 순으로 상태와 GPU 데이터를 준비한다. 각 인스턴스는 전용 캔버스를 갖는다.
2. invalidate는 대기 중인 RAF 하나만 유지한다. render는 CSS 크기·DPR를 읽고 깊이 버퍼를 초기화한 뒤 배치별 draw를 호출한다.
3. draw는 프로그램과 VAO를 바인딩하고 카메라·시간을 uniform으로 전달한 뒤 drawArraysInstanced를 한 번 호출한다.
4. 드래그·휠과 호스트 update는 같은 상태를 변경한다. ResizeObserver는 재렌더를 예약한다. 화면 밖이나 숨긴 탭에서는 RAF를 중단한다.
5. destroy는 RAF 취소 → 리스너와 관찰자 제거 → 배치 버퍼·VAO·프로그램 삭제 → 지원되는 경우 컨텍스트 해제 → 캔버스 제거 순서로 종료한다.

## 어디를 바꿀까
- **카메라** — core.js의 defaults/configure와 pointermove·wheel에서 범위와 조작감을 수정한다. 실제 원근 투영과 회전은 batch.js의 vertex에서 계산한다.
- **조명·머티리얼** — 기본 색 변화는 vertex의 shade와 fragment의 color 곱이다. 방향광에는 법선 속성을 추가하고 buildBatch의 VAO 설정과 데이터 검증을 함께 변경한다.
- **셰이더·이펙트** — 배치별 vertex/fragment로 교체한다. 위치는 location 0(vec3), 인스턴스는 location 1(vec4)이다. camera는 yaw/pitch/distance/aspect, time은 초 단위 누적 시간, pointSize는 기기 픽셀이다. 커스텀 varying의 타입과 이름을 두 셰이더에 맞춘다.
- **새 옵션** — 인스턴스 상태는 defaults/configure에 추가하고 draw까지 전달한다. 상태와 독립적인 초기화 설정은 mount가 읽는다.
- **동적인 장면** — 한 형상·한 셰이더 조합을 한 배치로 모은다. 반복 애니메이션은 time uniform을 사용한다. 현재 배치 교체는 전체 업로드이므로 매 프레임 교체하지 않는다. 부분 갱신이 필요하면 buildBatch에서 버퍼를 소유한 채 bufferSubData API를 확장한다.
- **텍스처·후처리** — 현재 텍스처나 프레임버퍼 할당은 없다. 추가할 때 생성한 자원의 삭제를 소유자의 dispose와 할당 중 실패 경로 양쪽에 등록한다. 별도 패스는 core.js의 render에서 깊이·블렌딩 상태와 뷰포트를 복원해야 한다.

## 수명과 성능
인스턴스 속성 divisor는 1, 형상 정점은 0을 유지한다. 배치가 많으면 프로그램·버퍼·드로우콜도 증가한다. 코어는 컬링이나 투명도 정렬을 자동 수행하지 않는다. context loss 후 이전 핸들을 재사용할 수 없다. 장면 교체 중 실패하면 새로 할당한 배치만 폐기한다. CPU 배열을 수정한 뒤에는 배치를 다시 전달해야 GPU에 반영된다. 모바일는 DPR, 화면 면적, 파티클 크기를 함께 조절하고 대상 기기에서 프레임 시간을 측정한다.
