# 3D Render Core · 0.1.0
랜딩이나 상세 페이지의 한 영역에 마운트하는 WebGL 2 배치 렌더러. 동일 형상의 삼각형이나 포인트를 인스턴스 데이터 하나로 묶어 배치당 한 번 그린다. 런타임 의존성과 빌드 단계가 없다.

## 참조 및 실행
저장소를 복제해 이 폴더의 `src/`를 사이트 정적 경로에 복사하거나, 프로젝트에서 `npm install ./path/to/packages/3d-render-core` 후 `import {mount} from '@byeonsun/3d-render-core'`로 참조한다. 릴리스 태그 규칙은 `3d-v0.1.0`이다. npm 레지스트리 배포는 별도다.

모듈 폴더에서 `python -m http.server 8000`을 실행한 뒤 `http://localhost:8000/demo/`를 연다. 드래그, 휠, 재생/정지, 창 크기 변경을 시험할 수 있다.

## 최소 사용 예제
```html
<div id="scene" style="height:320px"></div>
<script type="module">
import {mount} from './src/core.js';
const host = document.querySelector('#scene');
const fallback = error => { host.textContent = '3D 장면을 표시할 수 없습니다. ' + error.message; };
try {
  const scene = mount(host, {onError:fallback, batches:[{
    positions:new Float32Array([-1,-1,0, 1,-1,0, 0,1,0]),
    instances:new Float32Array([0,0,0,1])
  }]});
  scene.update({distance:5, playing:false});
  // SPA에서는 컴포넌트 언마운트 시 scene.destroy() 호출
} catch (error) { fallback(error); }
</script>
```

## API
`mount(container, options?)`에서 컨테이너는 높이가 있는 HTML 요소여야 한다. 반환값은 독립적인 `{update, destroy}` 인스턴스다. React의 effect 정리 함수나 Vue의 onBeforeUnmount에서 destroy를 호출한다.

|옵션|기본값|의미|
|---|---|---|
|batches|[]|아래 배치 목록. update 시 전체 목록 교체|
|yaw, pitch|0, 0|원점 중심 카메라 각도, 라디안|
|distance|12|양수, 원점까지 거리. 기본 셰이더 가시 깊이 약 0.1~1000|
|playing, speed|true, 1|시간 진행 여부와 배수. 정지 중에도 상태 변경 시 한 프레임 그림|
|maxDpr|2|양수, 픽셀 비율 상한. 저사양 기기에서는 1부터 측정|
|controls|true|마운트 시 드래그 회전과 휠 줌 활성화|
|label|'3D scene'|마운트 시 캔버스 접근성 이름|
|onError|없음|컨텍스트 손실 후 호출되는 콜백|

각 배치는 필수 `positions: Float32Array` (정점 xyz), `instances: Float32Array` (인스턴스별 x,y,z,균일 스케일)를 받는다. 기본 `mode: 'triangles'`에서는 세 정점이 삼각형 하나다. 파티클에는 `mode:'points'`와 원점 정점 하나를 사용한다. 선택값은 `color` (선형 RGB 세 값, 기본 [0.3,0.8,1]), `pointSize` (기본 2 CSS 픽셀, GPU별 상한 적용), `vertex`, `fragment` (GLSL ES 3.00 문자열)다.

`update(patch)`는 전달한 옵션만 갱신한다. 카메라와 시간 변경은 버퍼를 재생성하지 않는다. 배치 교체 시 신규 자원 업로드가 모두 성공해야 이전 장면을 해제한다. 대규모 교체 순간에는 두 장면의 메모리가 함께 필요하다. 마운트 전용 옵션은 update로 바뀌지 않는다.

`destroy()`는 반복 호출 가능하다. 이후 update는 RENDERER_DESTROYED를 던진다. WebGL 2 미지원은 WEBGL2_UNAVAILABLE, 잘못된 입력·셰이더·GPU 할당 오류는 예외로 반환한다. 컨텍스트 손실은 인스턴스 종료 후 WEBGL_CONTEXT_LOST를 onError로 전달한다. 호스트가 대체 콘텐츠 표시 또는 새 mount를 선택한다.

## 커밋
이 모듈을 변경하는 커밋은 모두 `3D:` 또는 `[3D]`로 시작한다. 예: `3D: 인스턴싱 렌더링 코어와 단독 데모 추가`. 확장 위치와 자원 소유권은 [ARCHITECTURE.md](./ARCHITECTURE.md)에 정리했다.
