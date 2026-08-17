let img = null; 
let sliderNumLines, sliderThickness, sliderThreshold, sliderRandomShift, sliderGradCenter;
let sliderRandomSkew; // ★ 랜덤 균일성(Skew) 슬라이더 추가
let cpBg, cpTop, cpMid, cpBot; 
let uploadBtn, saveBtn;

function setup() {
  let canvas = createCanvas(800, 800);
  canvas.parent('canvas-container'); 
  noStroke();
  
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

  let divTop = createDiv('Gradient Top:').parent(uiContainer).class('color-row');
  cpTop = createColorPicker('#000000').parent(divTop);

  let divMid = createDiv('Gradient Center:').parent(uiContainer).class('color-row');
  cpMid = createColorPicker('#FFFFFF').parent(divMid);

  let divBot = createDiv('Gradient Bottom:').parent(uiContainer).class('color-row');
  cpBot = createColorPicker('#000000').parent(divBot);

  createDiv('<hr style="border:0; border-top:1px solid #eee; margin:10px 0;">').parent(uiContainer);
  
  // 3. 슬라이더 설정
  createDiv('<b>3. Adjust Settings</b>').parent(uiContainer).class('label');

  createDiv('Number of Lines').parent(uiContainer).class('label');
  sliderNumLines = createSlider(10, 200, 80, 1).parent(uiContainer);
  
  createDiv('Line Thickness').parent(uiContainer).class('label');
  sliderThickness = createSlider(0.1, 1.0, 0.4, 0.05).parent(uiContainer);
  
  createDiv('Brightness Threshold').parent(uiContainer).class('label');
  sliderThreshold = createSlider(0, 255, 128, 1).parent(uiContainer);
  
  createDiv('Random Vertical Shift').parent(uiContainer).class('label');
  sliderRandomShift = createSlider(0, 100, 40, 1).parent(uiContainer);

  createDiv('Center Randomness').parent(uiContainer).class('label');
  sliderGradCenter = createSlider(0.0, 1.0, 0.5, 0.05).parent(uiContainer);

  // ★ 랜덤 균일성 조절 슬라이더 (1.0 = 완전 랜덤 균일, 높은 값 = 차분함+가끔 튐)
  createDiv('Random Uniformity (Skew)').parent(uiContainer).class('label');
  sliderRandomSkew = createSlider(0.2, 5.0, 1.0, 0.1).parent(uiContainer);

  createDiv('<hr style="border:0; border-top:1px solid #eee; margin:10px 0;">').parent(uiContainer);

  // 4. PNG 내보내기
  createDiv('<b>4. Export</b>').parent(uiContainer).class('label');
  saveBtn = createButton('Save as PNG');
  saveBtn.parent(uiContainer);
  saveBtn.mousePressed(saveImage);
}

// 📌 캔버스 자동 리사이징 업로드
function handleImageUpload(file) {
  if (file.type === 'image') {
    loadImage(file.data, (loadedImg) => {
      let maxDim = 800; 
      if (loadedImg.width > loadedImg.height) {
        loadedImg.resize(maxDim, 0); 
      } else {
        loadedImg.resize(0, maxDim); 
      }
      resizeCanvas(loadedImg.width, loadedImg.height);
      
      img = loadedImg;
      img.loadPixels();          
    });
  } else {
    alert('Please upload a valid image file (JPG, PNG).');
  }
}

function saveImage() {
  if (img) {
    saveCanvas('Logo_Visualizer', 'png');
  } else {
    alert('Please upload an image first!');
  }
}

// 📌 랜덤 값을 왜곡(Skew)시키는 커스텀 함수
function getSkewedRandom(maxRange, skewFactor) {
  // 0.0 ~ 1.0 사이의 랜덤 값에 제곱(pow)을 적용하여 확률을 왜곡시킴
  let r = pow(random(1.0), skewFactor);
  // 50% 확률로 양수 또는 음수로 방향 설정
  let sign = random(1.0) < 0.5 ? 1 : -1;
  return r * maxRange * sign;
}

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
  let randomSkew = sliderRandomSkew.value(); // ★ 슬라이더 값 읽어오기
  
  let cTop = color(cpTop.value());
  let cMid = color(cpMid.value());
  let cBot = color(cpBot.value());
  
  randomSeed(99); 
  
  let stepX = width / numLines;
  let rectWidth = stepX * lineThicknessRatio;
  let stepY = 2;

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
        
        // ★ 기본 random() 대신 왜곡이 적용된 getSkewedRandom() 사용 ★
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
          rect(i * stepX + offsetX, sy + randomOffset, rectWidth, stepY + 1);
        }
        
        startY = -1;
      }
    }
  }
}