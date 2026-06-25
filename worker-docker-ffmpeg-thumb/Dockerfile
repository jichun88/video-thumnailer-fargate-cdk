FROM jrottenberg/ffmpeg:4.4-ubuntu

RUN apt-get update --yes && \
    apt-get install curl unzip --yes && \
    apt-get clean --yes

# Install AWS v2 cli
RUN curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip" && \
    unzip awscliv2.zip && \
    ./aws/install && \
    rm -rf aws

WORKDIR /tmp/workdir

# Copy ffmpeg-thumb.sh to workdir
COPY ffmpeg-thumb.sh ffmpeg-thumb.sh

# make ffmpeg-thumb.sh executable by default
RUN chmod +x ffmpeg-thumb.sh

ENTRYPOINT ["./ffmpeg-thumb.sh"]
