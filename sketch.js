let img = null; 
let sliderNumLines, sliderThickness, sliderThreshold, sliderRandomShift, sliderGradCenter;
let sliderRandomSkew; 
let sliderExportScale; // ★ 고해상도 내보내기 배율 슬라이더
let cpBg, cpTop, cpMid, cpBot; 
let uploadBtn, saveBtn;

function setup() {
  let canvas = createCanvas(800, 800);
  canvas.parent('canvas-container'); 
  noStroke();
  
  // 컴퓨터 과부하를 막기 위해 슬라이더가 움직일 때만 다시 그리도록 설정
  noLoop(); 
  
  let uiContainer = select('#ui-container');

  // 1. 이미지 업로드
  createDiv('<b>1. Upload Logo Image</b>').parent(uiContainer).class('label');
  uploadBtn = createFileInput(handleImageUpload);
  uploadBtn.parent(uiContainer);
  
  createDiv('<hr style="border:0; border-top:1px solid #eee; margin:10px 0;">').parent(uiContainer);

  // 2. 색상 설정 (배경 + 그라데이션 3색상)
  createDiv('<b>2. Colors</b>').parent(uiContainer).class('label');
  
  let divBg = createDiv('Background Color:').parent(uiContainer).class('color-row');
  cpBg = createColorPicker('#FFFFFF').parent(divBg);
  cpBg.input(redraw); // 색상 변경 시 즉시 새로고침

  let divTop = createDiv('Gradient Top:').parent(uiContainer).class('color-row');
  cpTop = createColorPicker('#000000').parent(divTop);
  cpTop.input(redraw);

  let divMid = createDiv('Gradient Center:').parent(uiContainer).class('color-row');
  cpMid = createColorPicker('#FFFFFF').parent(divMid);
  cpMid.input(redraw);

  let divBot = createDiv('Gradient Bottom:').parent(uiContainer).class('color-row');
  cpBot = createColorPicker('#000000').parent(divBot);
  cpBot.input(redraw);

  createDiv('<hr style="border:0; border-top:1px solid #eee; margin:10px 0;">').parent(uiContainer);
  
  // 3. 렌더링 설정 슬라이더
  createDiv('<b>3. Adjust Settings</b>').parent(uiContainer).class('label');

  sliderNumLines = createSliderWithLabel('Number of Lines', 10, 200, 80, 1, uiContainer);
  sliderThickness = createSliderWithLabel('Line Thickness', 0.1, 1.0, 0.4, 0.05, uiContainer);
  sliderThreshold = createSliderWithLabel('Brightness Threshold', 0, 255, 128, 1, uiContainer);
  sliderRandomShift = createSliderWithLabel('Random Vertical Shift', 0, 100, 40, 1, uiContainer);
  sliderGradCenter = createSliderWithLabel('Center Randomness', 0.0, 1.0, 0.5, 0.05, uiContainer);
  sliderRandomSkew = createSliderWithLabel('Random Uniformity (Skew)', 0.2, 5.0, 1.0, 0.1, uiContainer);

  createDiv('<hr style="border:0; border-top:1px solid #eee; margin:10px 0;">').parent(uiContainer);

  // 4. 고해상도 내보내기 설정
  createDiv('<b>4. Export Options</b>').parent(uiContainer).class('label');
  
  // 1x(웹용) ~ 4x(초고화질 인쇄용) 배율 조절
  sliderExportScale = createSliderWithLabel('Resolution Scale (1x - 4x)', 1, 4, 2, 1, uiContainer);
  sliderExportScale.input(() => {
    // 픽셀 밀도를 조절하여 캔버스 해상도를 뻥튀기함
    pixelDensity(sliderExportScale.value());
    redraw();
  });

  saveBtn = createButton('Save as High-Res PNG');
  saveBtn.parent(uiContainer);
  saveBtn.mousePressed(saveImage);
  
  // 초기 픽셀 밀도 세팅 (기본 2배수)
  pixelDensity(sliderExportScale.value());
}

// 📌 슬라이더 생성 및 자동 새로고침(redraw) 연결 도우미 함수
function createSliderWithLabel(labelText, min, max, val, step, parentEl) {
  createDiv(labelText).parent(parentEl).class('label');
  let sld = createSlider(min, max, val, step).parent(parentEl);
  sld.input(redraw); 
  return sld;
}

// 📌 이미지 업로드
function handleImageUpload(file) {
  if (file.type === 'image') {
    loadImage(file.data, (loadedImg) => {
      let maxDim = 800; // 화면 표시용 기준 크기
      if (loadedImg.width > loadedImg.height) {
        loadedImg.resize(maxDim, 0); 
      } else {
        loadedImg.resize(0, maxDim); 
      }
      resizeCanvas(loadedImg.width, loadedImg.height);
      
      img = loadedImg;
      img.loadPixels();
      redraw(); // 이미지 업로드 완료 시 화면 그리기
    });
  } else {
    alert('Please upload a valid image file (JPG, PNG).');
  }
}

// 📌 이미지 저장
function saveImage() {
  if (img) {
    saveCanvas('Logo_Visualizer_HighRes', 'png');
  } else {
    alert('Please upload an image first!');
  }
}

// 📌 랜덤 왜곡 함수
function getSkewedRandom(maxRange, skewFactor) {
  let r = pow(random(1.0), skewFactor);
  let sign = random(1.0) < 0.5 ? 1 : -1;
  return r * maxRange * sign;
}

// 📌 메인 렌더링
function draw() {
  background(cpBg.value());
  
  if (!img) {
    fill(150);
    textAlign(CENTER, CENTER);
    textSize(18);
    text('Please upload an image to visualize.', width / 2, height / 2);
    return;
  }
  
  let numLines = sliderNumLines.value();
  let lineThicknessRatio = sliderThickness.value();
  let thresholdValue = sliderThreshold.value();
  let randomShiftRange = sliderRandomShift.value();
  let gradCenterRandom = sliderGradCenter.value();
  let randomSkew = sliderRandomSkew.value(); 
  
  let cTop = color(cpTop.value());
  let cMid = color(cpMid.value());
  let cBot = color(cpBot.value());
  
  randomSeed(99); 
  
  let stepX = width / numLines;
  let rectWidth = stepX * lineThicknessRatio;
  
  // ★ 그래디언트 끊김 현상 해결: 2칸씩 칠하던 것을 1칸 단위로 촘촘하게 칠함
  let stepY = 1; 

  for (let i = 0; i < numLines; i++) {
    let x = Math.floor(i * stepX); 
    let offsetX = (stepX - rectWidth) / 2;
    let startY = -1;
    
    for (let y = 0; y <= height; y++) {
      let isDark = false;
      
      if (y < height && x < width) {
        let index = (y * img.width + x) * 4;
        let r = img.pixels[index];
        let g = img.pixels[index + 1];
        let b = img.pixels[index + 2];
        
        let bright = (r + g + b) / 3.0;
        if (bright < thresholdValue) {
          isDark = true;
        }
      }
      
      if (isDark && startY === -1) {
        startY = y;
      } 
      else if (!isDark && startY !== -1) {
        let endY = y - 1;
        let segmentLength = endY - startY + 1;
        
        let randomOffset = getSkewedRandom(randomShiftRange, randomSkew);
        let randomRatio = getSkewedRandom(gradCenterRandom / 2, randomSkew);
        
        let centerRatio = constrain(0.5 + randomRatio, 0.0, 1.0);
        let actualCenterY = startY + (segmentLength * centerRatio);
        
        for (let sy = startY; sy <= endY; sy += stepY) {
          let interColor;
          
          if (sy <= actualCenterY) {
            if (actualCenterY === startY) {
              interColor = cMid;
            } else {
              let amt = map(sy, startY, actualCenterY, 0, 1);
              interColor = lerpColor(cTop, cMid, amt);
            }
          } else {
            if (actualCenterY === endY) {
              interColor = cMid;
            } else {
              let amt = map(sy, actualCenterY, endY, 0, 1);
              interColor = lerpColor(cMid, cBot, amt);
            }
          }
          
          fill(interColor);
          
          // stepY가 1이 되었으므로, 빈틈 방지를 위해 1.5픽셀 두께로 겹쳐 칠함 (더욱 부드러워짐)
          rect(i * stepX + offsetX, sy + randomOffset, rectWidth, 1.5);
        }
        
        startY = -1;
      }
    }
  }
}