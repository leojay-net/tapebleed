export type PipelineError =
  | { type: 'WebGL2NotAvailable' }
  | { type: 'ShaderCompilationFailed'; pass: string; log: string }
  | { type: 'TextureUploadFailed'; reason: string };

export type PipelineResult<T> =
  | { success: true; value: T }
  | { success: false; error: PipelineError };

export type UniformValue = number | boolean | readonly [number, number] | readonly [number, number, number];

export type ViewportSize = readonly [number, number];

export class ShaderPass {
  private gl: WebGL2RenderingContext;
  private fragmentShaderSource: string;
  private uniformNames: string[];
  private program: WebGLProgram | null = null;
  private uniformLocations: Map<string, WebGLUniformLocation> = new Map();
  private uniformTypes: Map<string, number> = new Map();
  private vertexBuffer: WebGLBuffer | null = null;
  private passName: string;

  constructor(
    gl: WebGL2RenderingContext,
    fragmentShaderSource: string,
    uniformNames: string[],
    passName: string = 'UnnamedPass'
  ) {
    this.gl = gl;
    this.fragmentShaderSource = fragmentShaderSource;
    this.uniformNames = uniformNames;
    this.passName = passName;
  }

  compile(): PipelineResult<void> {
    const gl = this.gl;

    // Standard vertex shader for full-screen quad
    const vertexShaderSource = `#version 300 es
      in vec2 a_position;
      out vec2 v_texCoord;
      
      void main() {
        v_texCoord = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    // Compile vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    if (!vertexShader) {
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: 'Failed to create vertex shader',
        },
      };
    }

    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(vertexShader) || 'Unknown error';
      gl.deleteShader(vertexShader);
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: `Vertex shader: ${log}`,
        },
      };
    }

    // Compile fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    if (!fragmentShader) {
      gl.deleteShader(vertexShader);
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: 'Failed to create fragment shader',
        },
      };
    }

    gl.shaderSource(fragmentShader, this.fragmentShaderSource);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(fragmentShader) || 'Unknown error';
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: `Fragment shader: ${log}`,
        },
      };
    }

    // Link program
    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: 'Failed to create shader program',
        },
      };
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'Unknown error';
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteProgram(program);
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: `Program linking: ${log}`,
        },
      };
    }

    // Clean up shaders (program retains reference)
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    this.program = program;

    const activeUniformCount: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let uniformIndex = 0; uniformIndex < activeUniformCount; uniformIndex += 1) {
      const uniformInfo = gl.getActiveUniform(program, uniformIndex);
      if (uniformInfo) {
        this.uniformTypes.set(uniformInfo.name, uniformInfo.type);
      }
    }

    for (const uniformName of this.uniformNames) {
      const location = gl.getUniformLocation(program, uniformName);
      if (location !== null) {
        this.uniformLocations.set(uniformName, location);
      }
    }

    // Create vertex buffer for full-screen quad
    this.vertexBuffer = gl.createBuffer();
    if (!this.vertexBuffer) {
      return {
        success: false,
        error: {
          type: 'ShaderCompilationFailed',
          pass: this.passName,
          log: 'Failed to create vertex buffer',
        },
      };
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    const positions = new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
       1,  1,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    return { success: true, value: undefined };
  }

  setUniforms(uniforms: Record<string, UniformValue>): void {
    if (!this.program) {
      return;
    }

    const gl = this.gl;
    gl.useProgram(this.program);

    for (const [name, value] of Object.entries(uniforms)) {
      const location = this.uniformLocations.get(name);
      if (!location) {
        continue;
      }
      this.writeUniform(location, this.uniformTypes.get(name), name, value);
    }
  }

  private writeUniform(
    location: WebGLUniformLocation,
    glType: number | undefined,
    name: string,
    value: UniformValue
  ): void {
    const gl = this.gl;
    if (typeof value === 'object') {
      if (value.length === 3) {
        if (glType !== gl.FLOAT_VEC3) {
          throw new Error(`Uniform ${name} in pass ${this.passName} is not a vec3`);
        }
        gl.uniform3f(location, value[0], value[1], value[2]);
        return;
      }
      if (glType !== gl.FLOAT_VEC2) {
        throw new Error(`Uniform ${name} in pass ${this.passName} is not a vec2`);
      }
      gl.uniform2f(location, value[0], value[1]);
      return;
    }

    const numericValue = typeof value === 'boolean' ? (value ? 1 : 0) : value;
    const isIntegerLike = glType === gl.INT || glType === gl.BOOL || glType === gl.SAMPLER_2D;
    if (isIntegerLike) {
      gl.uniform1i(location, numericValue);
    } else {
      gl.uniform1f(location, numericValue);
    }
  }

  render(
    inputTexture: WebGLTexture,
    outputFramebuffer: WebGLFramebuffer | null,
    viewportSize?: ViewportSize
  ): void {
    if (!this.program || !this.vertexBuffer) {
      return;
    }

    const gl = this.gl;

    // Bind output framebuffer (null means canvas)
    gl.bindFramebuffer(gl.FRAMEBUFFER, outputFramebuffer);
    if (viewportSize) {
      gl.viewport(0, 0, viewportSize[0], viewportSize[1]);
    }

    // Use shader program
    gl.useProgram(this.program);

    // Bind input texture
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, inputTexture);

    // Set the texture uniform (assumed to be named u_inputTexture)
    const textureLocation = this.uniformLocations.get('u_inputTexture');
    if (textureLocation) {
      gl.uniform1i(textureLocation, 0);
    }

    // Set up vertex attributes
    const positionLocation = gl.getAttribLocation(this.program, 'a_position');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    // Draw full-screen quad
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Clean up
    gl.disableVertexAttribArray(positionLocation);
  }

  dispose(): void {
    const gl = this.gl;
    if (this.program) {
      gl.deleteProgram(this.program);
      this.program = null;
    }
    if (this.vertexBuffer) {
      gl.deleteBuffer(this.vertexBuffer);
      this.vertexBuffer = null;
    }
    this.uniformLocations.clear();
    this.uniformTypes.clear();
  }
}
